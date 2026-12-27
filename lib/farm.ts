import type { Prisma } from '@prisma/client';
import {
  evaluateAnimal,
  evaluateTreatment,
  type AnimalStatus,
  type ProductResult,
  type Species,
  type TreatmentInput,
} from '@/lib/compliance';
import { formatAge, toDate, today, toIsoDate, type IsoDate } from '@/lib/dates';
import { prisma } from '@/lib/prisma';
import { REASON_LABELS } from '@/lib/validation/farm';

export interface TreatmentView {
  id: string;
  animalId: string;
  animalName: string;
  farmerName: string;
  medicine: string;
  dosage: string;
  reason: string;
  administeredOn: IsoDate;
  recordedBy: string;
  notes: string | null;
  costRupees: number | null;
  voidReason: string | null;
  canVoid: boolean;
  status: AnimalStatus;
  products: ProductResult[];
}

export interface AnimalView {
  id: string;
  passportCode: string;
  name: string;
  species: Species;
  breed: string | null;
  dateOfBirth: IsoDate | null;
  age: string | null;
  weightKg: number | null;
  nextCheckup: IsoDate | null;
  registeredOn: IsoDate;
  archived: boolean;
  status: AnimalStatus;
  products: ProductResult[];
  treatments: TreatmentView[];
}

export interface AlertView {
  id: string;
  animalName: string;
  farmerName: string;
  farmerPhone: string;
  message: string;
  response: string | null;
  createdOn: IsoDate;
}

export interface FarmProfile {
  farmName: string | null;
  farmState: string | null;
  farmLocation: string | null;
  vet: { name: string; phone: string } | null;
}

const animalInclude = {
  owner: { select: { name: true } },
  treatments: { orderBy: [{ administeredOn: 'desc' }, { createdAt: 'desc' }] },
} satisfies Prisma.AnimalInclude;

type AnimalRow = Prisma.AnimalGetPayload<{ include: typeof animalInclude }>;
type TreatmentRow = AnimalRow['treatments'][number];

const toInput = (
  treatment: Pick<
    TreatmentRow,
    'medicine' | 'administeredOn' | 'meatWithdrawalDays' | 'milkWithdrawalDays' | 'eggsWithdrawalDays'
  >,
): TreatmentInput => ({
  medicine: treatment.medicine,
  administeredOn: toIsoDate(treatment.administeredOn),
  labelDays: {
    Meat: treatment.meatWithdrawalDays,
    Milk: treatment.milkWithdrawalDays,
    Eggs: treatment.eggsWithdrawalDays,
  },
});

function toAnimalView(animal: AnimalRow, viewerId: string | null): AnimalView {
  const on = today();
  const species = animal.species as Species;
  const active = animal.treatments.filter((treatment) => !treatment.voidedAt);
  return {
    id: animal.id,
    passportCode: animal.passportCode,
    name: animal.name,
    species,
    breed: animal.breed,
    dateOfBirth: animal.dateOfBirth && toIsoDate(animal.dateOfBirth),
    age: animal.dateOfBirth && formatAge(toIsoDate(animal.dateOfBirth), on),
    weightKg: animal.weightKg,
    nextCheckup: animal.nextCheckup && toIsoDate(animal.nextCheckup),
    registeredOn: today(animal.createdAt),
    archived: !!animal.archivedAt,
    ...evaluateAnimal(species, active.map(toInput), on),
    treatments: animal.treatments.map((treatment) => {
      const input = toInput(treatment);
      return {
        id: treatment.id,
        animalId: animal.id,
        animalName: animal.name,
        farmerName: animal.owner.name,
        medicine: treatment.medicine,
        dosage: treatment.dosage,
        reason: REASON_LABELS[treatment.reason],
        administeredOn: input.administeredOn,
        recordedBy: treatment.recordedByName,
        notes: treatment.notes,
        costRupees: treatment.costRupees,
        voidReason: treatment.voidReason,
        canVoid: !treatment.voidedAt && viewerId !== null && treatment.recordedById === viewerId,
        status: evaluateAnimal(species, [input], on).status,
        products: evaluateTreatment(species, input, on),
      };
    }),
  };
}

const alertInclude = {
  animal: { select: { name: true } },
  farmer: { select: { name: true, phone: true } },
} satisfies Prisma.VetAlertInclude;

const toAlertView = (alert: Prisma.VetAlertGetPayload<{ include: typeof alertInclude }>): AlertView => ({
  id: alert.id,
  animalName: alert.animal.name,
  farmerName: alert.farmer.name,
  farmerPhone: alert.farmer.phone,
  message: alert.message,
  response: alert.response,
  createdOn: today(alert.createdAt),
});

export async function getFarmerDashboard(farmerId: string) {
  const [profile, animals, alerts, inspections] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: farmerId },
      select: { farmName: true, farmState: true, farmLocation: true, vet: { select: { name: true, phone: true } } },
    }),
    prisma.animal.findMany({
      where: { ownerId: farmerId, archivedAt: null },
      include: animalInclude,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.vetAlert.findMany({
      where: { farmerId },
      include: alertInclude,
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.inspection.findMany({ where: { farmerId }, orderBy: { scheduledFor: 'desc' }, take: 10 }),
  ]);
  return {
    today: today(),
    profile: profile satisfies FarmProfile,
    animals: animals.map((animal) => toAnimalView(animal, farmerId)),
    alerts: alerts.map(toAlertView),
    inspections: inspections.map(({ id, scheduledFor, outcome, findings }) => ({
      id,
      scheduledFor: toIsoDate(scheduledFor),
      outcome,
      findings,
    })),
  };
}
export type FarmerDashboardData = Awaited<ReturnType<typeof getFarmerDashboard>>;

export async function getVetDashboard(vetId: string) {
  const [farmers, alerts] = await Promise.all([
    prisma.user.findMany({
      where: { vetId, role: 'FARMER' },
      select: {
        id: true,
        name: true,
        phone: true,
        farmName: true,
        animals: { where: { archivedAt: null }, include: animalInclude, orderBy: { name: 'asc' } },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.vetAlert.findMany({
      where: { vetId },
      include: alertInclude,
      orderBy: [{ respondedAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'desc' }],
      take: 50,
    }),
  ]);
  return {
    today: today(),
    farmers: farmers.map(({ animals, ...farmer }) => ({
      ...farmer,
      animals: animals.map((animal) => toAnimalView(animal, vetId)),
    })),
    alerts: alerts.map(toAlertView),
  };
}
export type VetDashboardData = Awaited<ReturnType<typeof getVetDashboard>>;

const USAGE_MONTHS = 6;
const USAGE_WEEKS = 8;

export async function getAuthorityDashboard() {
  const on = today();
  const [year, month] = on.split('-').map(Number);
  const months = Array.from({ length: USAGE_MONTHS }, (_, index) =>
    new Date(Date.UTC(year, month - USAGE_MONTHS + index, 1)).toISOString().slice(0, 7),
  );
  const since = toDate(`${months[0]}-01`);

  const [farmers, usage, inspections] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'FARMER' },
      select: {
        id: true,
        name: true,
        phone: true,
        farmName: true,
        farmState: true,
        farmLocation: true,
        animals: {
          where: { archivedAt: null },
          select: {
            species: true,
            treatments: {
              where: { voidedAt: null },
              select: {
                medicine: true,
                administeredOn: true,
                meatWithdrawalDays: true,
                milkWithdrawalDays: true,
                eggsWithdrawalDays: true,
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.treatment.findMany({
      where: { voidedAt: null, administeredOn: { gte: since } },
      select: {
        reason: true,
        administeredOn: true,
        costRupees: true,
        animal: { select: { owner: { select: { farmState: true } } } },
      },
    }),
    prisma.inspection.findMany({
      include: { farmer: { select: { name: true, farmName: true } } },
      orderBy: { scheduledFor: 'desc' },
    }),
  ]);

  const farms = farmers.map(({ animals, ...farmer }) => {
    const statuses = animals.map(
      ({ species, treatments }) => evaluateAnimal(species as Species, treatments.map(toInput), on).status,
    );
    return {
      ...farmer,
      animalCount: animals.length,
      safeCount: statuses.filter((status) => status === 'safe').length,
      notSafeCount: statuses.filter((status) => status === 'not-safe').length,
    };
  });

  const count = (keys: string[]) => {
    const totals = new Map<string, number>();
    for (const key of keys) totals.set(key, (totals.get(key) ?? 0) + 1);
    return [...totals].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  };

  const weekAgo = (date: IsoDate) => Math.floor((toDate(on).getTime() - toDate(date).getTime()) / (7 * 86_400_000));
  const usageDates = usage.map(({ administeredOn }) => toIsoDate(administeredOn));
  const animalCount = farms.reduce((total, farm) => total + farm.animalCount, 0);
  const open = inspections.filter(({ outcome }) => !outcome);

  return {
    today: on,
    farms,
    inspections: inspections.map(({ id, farmer, scheduledFor, outcome, findings }) => ({
      id,
      farmName: farmer.farmName ?? farmer.name,
      scheduledFor: toIsoDate(scheduledFor),
      outcome,
      findings,
    })),
    cards: {
      farms: farms.length,
      scheduled: open.filter(({ scheduledFor }) => toIsoDate(scheduledFor) >= on).length,
      pending: open.filter(({ scheduledFor }) => toIsoDate(scheduledFor) < on).length,
      violations: inspections.filter(({ outcome }) => outcome === 'VIOLATION').length,
    },
    /** Null when no animals are registered. */
    safePercent: animalCount
      ? Math.round((farms.reduce((total, farm) => total + farm.safeCount, 0) / animalCount) * 100)
      : null,
    usageByState: count(usage.map(({ animal }) => animal.owner.farmState ?? 'Not set')),
    usageByReason: count(usage.map(({ reason }) => REASON_LABELS[reason])),
    usageByWeek: Array.from({ length: USAGE_WEEKS }, (_, index) => {
      const age = USAGE_WEEKS - 1 - index;
      return {
        week: toIsoDate(new Date(toDate(on).getTime() - (age * 7 + 6) * 86_400_000)),
        treatments: usageDates.filter((date) => weekAgo(date) === age).length,
      };
    }),
    usageByMonth: months.map((name) => {
      const rows = usage.filter(({ administeredOn }) => toIsoDate(administeredOn).startsWith(name));
      return {
        month: name,
        cost: rows.reduce((total, { costRupees }) => total + (costRupees ?? 0), 0),
        treatments: rows.length,
      };
    }),
  };
}
export type AuthorityDashboardData = Awaited<ReturnType<typeof getAuthorityDashboard>>;

/** Public data only: no phone number, cost or private notes. */
export async function getPassport(passportCode: string) {
  const animal = await prisma.animal.findUnique({
    where: { passportCode },
    include: {
      ...animalInclude,
      owner: { select: { name: true, farmName: true, farmState: true, farmLocation: true } },
    },
  });
  if (!animal) return null;
  const view = toAnimalView(animal, null);
  const { name, farmName, farmState, farmLocation } = animal.owner;
  return {
    passportCode,
    name: view.name,
    species: view.species,
    breed: view.breed,
    age: view.age,
    registeredOn: view.registeredOn,
    archived: view.archived,
    status: view.status,
    products: view.products,
    farm: farmName ?? name,
    location: [farmLocation, farmState].filter(Boolean).join(', ') || null,
    checkedOn: today(),
    treatments: view.treatments.map(({ id, medicine, administeredOn, recordedBy, products, voidReason }) => ({
      id,
      medicine,
      administeredOn,
      recordedBy,
      products,
      voided: voidReason !== null,
    })),
  };
}
export type Passport = NonNullable<Awaited<ReturnType<typeof getPassport>>>;
