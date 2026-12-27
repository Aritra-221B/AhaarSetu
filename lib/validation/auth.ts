import { z } from 'zod';
import { SELF_SIGNUP_ROLES } from '@/lib/roles';

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number.');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .refine((password) => new TextEncoder().encode(password).length <= 72, 'Password is too long.');

export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Full name must be at least 2 characters.')
  .max(100, 'Full name must be at most 100 characters.');

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'Password is required.').max(72),
});

export const registerSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  password: passwordSchema,
  role: z.enum(SELF_SIGNUP_ROLES, { message: 'Please select a role.' }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
