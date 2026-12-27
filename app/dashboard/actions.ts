'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import type { z } from 'zod';
import { auth } from '@/auth';
import { firstFieldErrors, type ActionResult } from '@/lib/action-result';
import { canonicalMedicine, PRODUCTS_BY_SPECIES, type Species } from '@/lib/compliance';
import { toDate, today, toIsoDate } from '@/lib/dates';
import { newPassportCode } from '@/lib/passport-code';
import { prisma } from '@/lib/prisma';
import { clientIp, consumeRateLimit } from '@/lib/rate-limit';
import type { UserRole } from '@/lib/roles';
import {
  alertResponseSchema,
  alertSchema,
  completeInspectionSchema,
  connectVetSchema,
  createAnimalSchema,
  farmProfileSchema,
  scheduleInspectionSchema,
  treatmentSchema,
  updateAnimalSchema,
  voidTreatmentSchema,
} from '@/lib/validation/farm';

type FormResult = ActionResult<string>;
type User = { id: string; role: UserRole; name: string };

const NOT_FOUND: FormResult = { ok: false, message: 'That record was not found, or you no longer have access to it.' };

/** Every action goes through here, so none can run without a session, the right role and valid input. */
async function run<Schema extends z.ZodType>(
  roles: UserRole[],
  schema: Schema,
  input: unknown,
  action: (data: z.infer<Schema>, user: User) => Promise<FormResult | void>,
): Promise<FormResult> {
  const session = await auth();
  if (!session?.user || !roles.includes(session.user.role)) {
    return { ok: false, message: 'You are not allowed to do this. Please log in again.' };
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: firstFieldErrors(parsed.error) };

  const { id, role, name } = session.user;
  const result = await action(parsed.data, { id, role, name: name ?? '' });
  if (result && !result.ok) return result;
  revalidatePath('/dashboard');
  return { ok: true };
}

const optionalDate = (date: string | undefined) => (date ? toDate(date) : null);

/** Limits a query to animals this user may work with: their own, or those of farmers who connected them as vet. */
const accessibleAnimal = (id: string, user: User) => ({
  id,
  archivedAt: null,
  ...(user.role === 'FARMER' ? { ownerId: user.id } : { owner: { vetId: user.id } }),
});

export async function createAnimal(input: unknown): Promise<FormResult> {
  return run(['FARMER'], createAnimalSchema, input, async (data, user) => {
    await prisma.animal.create({
      data: {
        ownerId: user.id,
        passportCode: newPassportCode(),
        name: data.name,
        species: data.species,
        breed: data.breed ?? null,
        weightKg: data.weightKg ?? null,
        dateOfBirth: optionalDate(data.dateOfBirth),
        nextCheckup: optionalDate(data.nextCheckup),
      },
    });
  });
}

export async function updateAnimal(input: unknown): Promise<FormResult> {
  return run(['FARMER'], updateAnimalSchema, input, async (data, user) => {
    const { count } = await prisma.animal.updateMany({
      where: { id: data.animalId, ownerId: user.id, archivedAt: null },
      data: {
        name: data.name,
        breed: data.breed ?? null,
        weightKg: data.weightKg ?? null,
        nextCheckup: optionalDate(data.nextCheckup),
      },
    });
    if (count === 0) return NOT_FOUND;
  });
}

export async function archiveAnimal(input: unknown): Promise<FormResult> {
  return run(['FARMER'], updateAnimalSchema.pick({ animalId: true }), input, async ({ animalId }, user) => {
    const { count } = await prisma.animal.updateMany({
      where: { id: animalId, ownerId: user.id, archivedAt: null },
      data: { archivedAt: new Date() },
    });
    if (count === 0) return NOT_FOUND;
  });
}

export async function recordTreatment(input: unknown): Promise<FormResult> {
  return run(['FARMER', 'VETERINARIAN'], treatmentSchema, input, async (data, user) => {
    const animal = await prisma.animal.findFirst({
      where: accessibleAnimal(data.animalId, user),
      select: { species: true, dateOfBirth: true },
    });
    if (!animal) return NOT_FOUND;
    if (animal.dateOfBirth && data.administeredOn < toIsoDate(animal.dateOfBirth)) {
      return { ok: false, fieldErrors: { administeredOn: 'The date is before the animal was born.' } };
    }
    const products = PRODUCTS_BY_SPECIES[animal.species as Species];
    await prisma.treatment.create({
      data: {
        animalId: data.animalId,
        recordedById: user.id,
        recordedByName: user.role === 'VETERINARIAN' ? `${user.name} (vet)` : `${user.name} (farmer)`,
        medicine: canonicalMedicine(data.medicine),
        dosage: data.dosage,
        reason: data.reason,
        administeredOn: toDate(data.administeredOn),
        meatWithdrawalDays: products.includes('Meat') ? data.meatWithdrawalDays : null,
        milkWithdrawalDays: products.includes('Milk') ? data.milkWithdrawalDays : null,
        eggsWithdrawalDays: products.includes('Eggs') ? data.eggsWithdrawalDays : null,
        costRupees: data.costRupees,
        notes: data.notes,
      },
    });
  });
}

/** Only the person who recorded a treatment can void it, so a farmer can't remove a vet's record. */
export async function voidTreatment(input: unknown): Promise<FormResult> {
  return run(['FARMER', 'VETERINARIAN'], voidTreatmentSchema, input, async (data, user) => {
    const { count } = await prisma.treatment.updateMany({
      where: { id: data.treatmentId, recordedById: user.id, voidedAt: null },
      data: { voidedAt: new Date(), voidReason: data.voidReason },
    });
    if (count === 0) return NOT_FOUND;
  });
}

export async function updateFarmProfile(input: unknown): Promise<FormResult> {
  return run(['FARMER'], farmProfileSchema, input, async (data, user) => {
    await prisma.user.update({ where: { id: user.id }, data });
  });
}

export async function connectVet(input: unknown): Promise<FormResult> {
  return run(['FARMER'], connectVetSchema, input, async ({ phone }, user) => {
    const ip = clientIp(await headers());
    const allowed =
      (await consumeRateLimit({ key: `connect-vet:${user.id}`, limit: 10, windowMs: 60 * 60 * 1000 })) &&
      (await consumeRateLimit({ key: `connect-vet-ip:${ip}`, limit: 100, windowMs: 60 * 60 * 1000 }));
    if (!allowed) return { ok: false, message: 'Too many attempts. Please try again in an hour.' };

    const vet = await prisma.user.findFirst({ where: { phone, role: 'VETERINARIAN' }, select: { id: true } });
    if (!vet) return { ok: false, fieldErrors: { phone: 'No veterinarian is registered with this number.' } };
    await prisma.user.update({ where: { id: user.id }, data: { vetId: vet.id } });
  });
}

export async function sendVetAlert(input: unknown): Promise<FormResult> {
  return run(['FARMER'], alertSchema, input, async (data, user) => {
    const animal = await prisma.animal.findFirst({
      where: accessibleAnimal(data.animalId, user),
      select: { owner: { select: { vetId: true } } },
    });
    if (!animal) return NOT_FOUND;
    if (!animal.owner.vetId) return { ok: false, message: 'Connect a vet in the Farm Profile tab first.' };
    await prisma.vetAlert.create({
      data: { farmerId: user.id, vetId: animal.owner.vetId, animalId: data.animalId, message: data.message },
    });
  });
}

export async function respondToAlert(input: unknown): Promise<FormResult> {
  return run(['VETERINARIAN'], alertResponseSchema, input, async (data, user) => {
    const { count } = await prisma.vetAlert.updateMany({
      where: { id: data.alertId, vetId: user.id, respondedAt: null },
      data: { response: data.response, respondedAt: new Date() },
    });
    if (count === 0) return NOT_FOUND;
  });
}

export async function scheduleInspection(input: unknown): Promise<FormResult> {
  return run(['AUTHORITY'], scheduleInspectionSchema, input, async (data, user) => {
    const farmer = await prisma.user.findFirst({
      where: { id: data.farmerId, role: 'FARMER' },
      select: { inspections: { where: { outcome: null }, select: { id: true }, take: 1 } },
    });
    if (!farmer) return NOT_FOUND;
    if (farmer.inspections.length > 0) return { ok: false, message: 'This farm already has an open inspection.' };
    await prisma.inspection.create({
      data: { farmerId: data.farmerId, officerId: user.id, scheduledFor: toDate(data.scheduledFor) },
    });
  });
}

export async function completeInspection(input: unknown): Promise<FormResult> {
  return run(['AUTHORITY'], completeInspectionSchema, input, async (data) => {
    const { count } = await prisma.inspection.updateMany({
      where: { id: data.inspectionId, outcome: null, scheduledFor: { lte: toDate(today()) } },
      data: { outcome: data.outcome, findings: data.findings, completedAt: new Date() },
    });
    if (count === 0) return { ok: false, message: 'This inspection is already completed or not due yet.' };
  });
}
