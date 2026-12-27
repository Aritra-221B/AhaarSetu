import { randomInt } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import {
  archiveAnimal,
  completeInspection,
  connectVet,
  createAnimal,
  recordTreatment,
  respondToAlert,
  scheduleInspection,
  sendVetAlert,
  updateAnimal,
  voidTreatment,
} from '@/app/dashboard/actions';
import { addDays, today } from '@/lib/dates';
import { getAuthorityDashboard, getFarmerDashboard, getPassport, getVetDashboard } from '@/lib/farm';
import { prisma } from '@/lib/prisma';
import type { UserRole } from '@/lib/roles';

type User = { id: string; name: string; phone: string; role: UserRole };
let current: User | null = null;

vi.mock('@/auth', () => ({ auth: async () => (current ? { user: current } : null) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': 'test-dashboard' }) }));

const makeUser = (name: string, role: UserRole): Promise<User> =>
  prisma.user.create({ data: { name, role, phone: `7${randomInt(1e8, 1e9)}`, passwordHash: 'x' } });

let farmer: User, otherFarmer: User, vet: User, otherVet: User, officer: User;
let animalId: string;

const treatment = (overrides = {}) => ({
  animalId,
  medicine: 'amoxicillin',
  dosage: '10 ml',
  reason: 'RESPIRATORY',
  administeredOn: today(),
  ...overrides,
});

beforeAll(async () => {
  [farmer, otherFarmer, vet, otherVet, officer] = await Promise.all([
    makeUser('Farmer', 'FARMER'),
    makeUser('Other farmer', 'FARMER'),
    makeUser('Vet', 'VETERINARIAN'),
    makeUser('Other vet', 'VETERINARIAN'),
    makeUser('Officer', 'AUTHORITY'),
  ]);
});

beforeEach(async () => {
  await prisma.animal.deleteMany({ where: { ownerId: farmer.id } });
  await prisma.inspection.deleteMany({ where: { farmerId: farmer.id } });
  await prisma.user.update({ where: { id: farmer.id }, data: { vetId: vet.id } });
  current = farmer;
  expect(await createAnimal({ name: 'Gauri', species: 'Cattle', breed: '', weightKg: '', dateOfBirth: '', nextCheckup: '' })).toEqual({ ok: true });
  animalId = (await prisma.animal.findFirstOrThrow({ where: { ownerId: farmer.id } })).id;
});

afterAll(async () => {
  const ids = [farmer, otherFarmer, vet, otherVet, officer].map(({ id }) => id);
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  await prisma.rateLimit.deleteMany({ where: { key: { contains: 'connect-vet' } } });
});

it('rejects visitors and users with the wrong role', async () => {
  current = null;
  expect(await createAnimal({ name: 'X', species: 'Cattle' })).toMatchObject({ ok: false });
  current = officer;
  expect(await recordTreatment(treatment())).toMatchObject({ ok: false });
  current = farmer;
  expect(await scheduleInspection({ farmerId: farmer.id, scheduledFor: today() })).toMatchObject({ ok: false });
  expect(await prisma.treatment.count({ where: { animalId } })).toBe(0);
});

it("keeps other farmers and unconnected vets away from a farmer's animals", async () => {
  for (const outsider of [otherFarmer, otherVet]) {
    current = outsider;
    expect(await recordTreatment(treatment())).toMatchObject({ ok: false });
  }
  current = otherFarmer;
  expect(await updateAnimal({ animalId, name: 'Stolen' })).toMatchObject({ ok: false });
  expect(await archiveAnimal({ animalId })).toMatchObject({ ok: false });
  expect((await getVetDashboard(otherVet.id)).farmers).toEqual([]);
  expect((await getFarmerDashboard(otherFarmer.id)).animals).toEqual([]);
});

it('shows a vet treatment to the farmer and on the public passport, without private data', async () => {
  current = vet;
  expect(await recordTreatment(treatment({ notes: 'private note', costRupees: '450' }))).toEqual({ ok: true });

  const [animal] = (await getFarmerDashboard(farmer.id)).animals;
  expect(animal).toMatchObject({ status: 'not-safe', treatments: [{ medicine: 'Amoxicillin', recordedBy: 'Vet (vet)' }] });

  const passport = await getPassport(animal.passportCode);
  expect(passport).toMatchObject({ status: 'not-safe', treatments: [{ medicine: 'Amoxicillin' }] });
  const published = JSON.stringify(passport);
  for (const secret of ['private note', '450', farmer.phone, farmer.id]) expect(published).not.toContain(secret);
});

it('lets only the person who recorded a treatment void it, and keeps the record', async () => {
  current = vet;
  await recordTreatment(treatment());
  const { id } = await prisma.treatment.findFirstOrThrow({ where: { animalId } });

  current = farmer;
  expect(await voidTreatment({ treatmentId: id, voidReason: 'hide it' })).toMatchObject({ ok: false });
  expect((await getFarmerDashboard(farmer.id)).animals[0].status).toBe('not-safe');

  current = vet;
  expect(await voidTreatment({ treatmentId: id, voidReason: 'Wrong animal' })).toEqual({ ok: true });
  const [animal] = (await getFarmerDashboard(farmer.id)).animals;
  expect(animal).toMatchObject({ status: 'safe', treatments: [{ voidReason: 'Wrong animal' }] });
});

it('validates treatment input', async () => {
  expect(await recordTreatment(treatment({ administeredOn: addDays(today(), 1) }))).toMatchObject({
    fieldErrors: { administeredOn: 'The date cannot be in the future.' },
  });
  expect(await recordTreatment(treatment({ medicine: ' ', reason: 'NOPE', meatWithdrawalDays: '-3' }))).toMatchObject({
    fieldErrors: { medicine: expect.any(String), reason: expect.any(String), meatWithdrawalDays: expect.any(String) },
  });
});

it('keeps the passport of an animal that left the farm', async () => {
  const { passportCode } = await prisma.animal.findUniqueOrThrow({ where: { id: animalId } });
  expect(await archiveAnimal({ animalId })).toEqual({ ok: true });
  expect((await getFarmerDashboard(farmer.id)).animals).toEqual([]);
  expect(await getPassport(passportCode)).toMatchObject({ archived: true });
  expect(await recordTreatment(treatment())).toMatchObject({ ok: false });
});

it('connects only registered vets and moves access to the new vet', async () => {
  expect(await connectVet({ phone: otherFarmer.phone })).toMatchObject({ fieldErrors: { phone: expect.any(String) } });
  expect(await connectVet({ phone: otherVet.phone })).toEqual({ ok: true });
  current = vet;
  expect(await recordTreatment(treatment())).toMatchObject({ ok: false });
  current = otherVet;
  expect(await recordTreatment(treatment())).toEqual({ ok: true });
});

it('delivers a message to the vet and the reply to the farmer', async () => {
  expect(await sendVetAlert({ animalId, message: 'Not eating' })).toEqual({ ok: true });
  const [alert] = (await getVetDashboard(vet.id)).alerts;
  expect(alert).toMatchObject({ message: 'Not eating', response: null });

  current = otherVet;
  expect(await respondToAlert({ alertId: alert.id, response: 'Hi' })).toMatchObject({ ok: false });
  current = vet;
  expect(await respondToAlert({ alertId: alert.id, response: 'I will visit' })).toEqual({ ok: true });
  expect((await getFarmerDashboard(farmer.id)).alerts[0].response).toBe('I will visit');
});

it('runs one inspection at a time and shows the result to the farmer', async () => {
  current = officer;
  const visit = { farmerId: farmer.id, scheduledFor: today() };
  expect(await scheduleInspection({ ...visit, farmerId: vet.id })).toMatchObject({ ok: false });
  expect(await scheduleInspection(visit)).toEqual({ ok: true });
  expect(await scheduleInspection(visit)).toMatchObject({ ok: false });

  const { id } = await prisma.inspection.findFirstOrThrow({ where: { farmerId: farmer.id } });
  const result = { inspectionId: id, outcome: 'VIOLATION', findings: 'Milk sold early' };
  expect(await completeInspection(result)).toEqual({ ok: true });
  expect(await completeInspection(result)).toMatchObject({ ok: false });
  expect((await getFarmerDashboard(farmer.id)).inspections).toMatchObject([{ outcome: 'VIOLATION' }]);
  expect((await getAuthorityDashboard()).farms.find((farm) => farm.id === farmer.id)).toMatchObject({ animalCount: 1 });
});
