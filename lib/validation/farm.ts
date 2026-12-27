import { z } from 'zod';
import { SPECIES } from '@/lib/compliance';
import { isIsoDate, today } from '@/lib/dates';
import { phoneSchema } from '@/lib/validation/auth';

export const TREATMENT_REASONS = ['RESPIRATORY', 'DIGESTIVE', 'PREVENTIVE', 'OTHER'] as const;
export const REASON_LABELS: Record<(typeof TREATMENT_REASONS)[number], string> = {
  RESPIRATORY: 'Respiratory',
  DIGESTIVE: 'Digestive',
  PREVENTIVE: 'Preventive',
  OTHER: 'Other',
};

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh',
  'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
] as const;

/** Forms send an empty string for a field left blank. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (typeof value === 'string' && value.trim() === '' ? undefined : value), schema.optional());

const text = (label: string, max: number) =>
  z.string({ message: `${label} is required.` }).trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);

const dateSchema = z.string({ message: 'Choose a date.' }).refine(isIsoDate, 'Choose a valid date.');
const pastDate = dateSchema.refine((date) => date <= today(), 'The date cannot be in the future.');
const futureDate = dateSchema.refine((date) => date >= today(), 'The date cannot be in the past.');

const wholeNumber = (label: string, max: number) =>
  z.coerce
    .number({ message: `${label} must be a number.` })
    .int(`${label} must be a whole number.`)
    .min(0, `${label} cannot be negative.`)
    .max(max, `${label} is too large.`);

const animalDetails = {
  name: text('Name', 60),
  breed: optional(z.string().trim().max(60, 'Breed is too long.')),
  weightKg: optional(
    z.coerce.number({ message: 'Weight must be a number.' }).positive('Weight must be above 0.').max(3000, 'Weight is too large.'),
  ),
  nextCheckup: optional(dateSchema),
};

export const createAnimalSchema = z.object({
  ...animalDetails,
  species: z.enum(SPECIES, { message: 'Select a species.' }),
  dateOfBirth: optional(pastDate),
});

export const updateAnimalSchema = z.object({ animalId: z.string().min(1), ...animalDetails });

export const treatmentSchema = z.object({
  animalId: z.string({ message: 'Select an animal.' }).min(1, 'Select an animal.'),
  medicine: text('Medicine', 80),
  dosage: text('Dosage', 80),
  reason: z.enum(TREATMENT_REASONS, { message: 'Select a reason.' }),
  administeredOn: pastDate,
  meatWithdrawalDays: optional(wholeNumber('Withdrawal days', 365)),
  milkWithdrawalDays: optional(wholeNumber('Withdrawal days', 365)),
  eggsWithdrawalDays: optional(wholeNumber('Withdrawal days', 365)),
  costRupees: optional(wholeNumber('Cost', 10_000_000)),
  notes: optional(z.string().trim().max(500, 'Notes are too long.')),
});

export const voidTreatmentSchema = z.object({
  treatmentId: z.string().min(1),
  voidReason: text('Reason', 200),
});

export const farmProfileSchema = z.object({
  farmName: text('Farm name', 100),
  farmState: z.enum(INDIAN_STATES, { message: 'Select a state.' }),
  farmLocation: text('Village or town', 100),
});

export const connectVetSchema = z.object({ phone: phoneSchema });
export const alertSchema = z.object({ animalId: z.string().min(1, 'Select an animal.'), message: text('Message', 500) });
export const alertResponseSchema = z.object({ alertId: z.string().min(1), response: text('Response', 500) });
export const scheduleInspectionSchema = z.object({ farmerId: z.string().min(1), scheduledFor: futureDate });
export const completeInspectionSchema = z.object({
  inspectionId: z.string().min(1),
  outcome: z.enum(['COMPLIANT', 'VIOLATION'], { message: 'Select an outcome.' }),
  findings: text('Findings', 1000),
});
