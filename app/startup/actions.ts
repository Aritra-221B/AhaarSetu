'use server';

import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { registerSchema, type RegisterInput } from '@/lib/validation/auth';

export type RegisterResult =
  | { ok: true }
  | { ok: false; fieldErrors: Partial<Record<keyof RegisterInput, string>> };

export async function registerUser(input: RegisterInput): Promise<RegisterResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return {
      ok: false,
      fieldErrors: Object.fromEntries(
        Object.entries(fieldErrors).map(([field, messages]) => [field, messages?.[0]]),
      ),
    };
  }

  const { name, phone, password, role } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    await prisma.user.create({ data: { name, phone, passwordHash, role } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: false, fieldErrors: { phone: 'An account with this mobile number already exists.' } };
    }
    throw error;
  }

  return { ok: true };
}
