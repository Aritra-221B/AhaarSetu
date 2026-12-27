'use server';

import bcrypt from 'bcryptjs';
import { headers } from 'next/headers';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { OtpUnavailableError, sendOtp, verifyOtp } from '@/lib/otp';
import { prisma } from '@/lib/prisma';
import { clientIp, consumeRateLimit } from '@/lib/rate-limit';
import {
  phoneSchema,
  resetPasswordSchema,
  verifiedRegisterSchema,
  type ResetPasswordInput,
  type VerifiedRegisterInput,
} from '@/lib/validation/auth';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

export type ActionResult<Field extends string = never> =
  | { ok: true }
  | { ok: false; message?: string; fieldErrors?: Partial<Record<Field, string>> };

const SMS_UNAVAILABLE = 'SMS verification is unavailable right now. Please try again later.';

function firstFieldErrors<T>(error: z.ZodError<T>): Partial<Record<keyof T & string, string>> {
  const { fieldErrors } = z.flattenError(error);
  return Object.fromEntries(
    Object.entries(fieldErrors as Record<string, string[] | undefined>).map(([field, messages]) => [
      field,
      messages?.[0],
    ]),
  ) as Partial<Record<keyof T & string, string>>;
}

/** Sends a code whether or not the number is registered, so the response can't reveal which numbers are. */
export async function requestOtp(rawPhone: string): Promise<ActionResult> {
  const parsed = phoneSchema.safeParse(rawPhone);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const phone = parsed.data;

  const ip = clientIp(await headers());
  if (!(await consumeRateLimit({ key: `otp-send-ip:${ip}`, limit: 20, windowMs: HOUR_MS }))) {
    return { ok: false, message: 'Too many codes requested. Please try again in an hour.' };
  }
  if (!(await consumeRateLimit({ key: `otp-send-cooldown:${phone}`, limit: 1, windowMs: MINUTE_MS / 2 }))) {
    return { ok: false, message: 'Please wait 30 seconds before requesting another code.' };
  }
  if (!(await consumeRateLimit({ key: `otp-send-phone:${phone}`, limit: 5, windowMs: HOUR_MS }))) {
    return { ok: false, message: 'Too many codes requested. Please try again in an hour.' };
  }

  try {
    await sendOtp(phone);
  } catch (error) {
    if (!(error instanceof OtpUnavailableError)) throw error;
    console.error(error);
    return { ok: false, message: SMS_UNAVAILABLE };
  }
  return { ok: true };
}

async function checkOtp(phone: string, code: string): Promise<ActionResult<'code'>> {
  const ip = clientIp(await headers());
  if (!(await consumeRateLimit({ key: `otp-check-ip:${ip}`, limit: 30, windowMs: 15 * MINUTE_MS }))) {
    return { ok: false, message: 'Too many attempts. Please try again in 15 minutes.' };
  }
  try {
    if (await verifyOtp(phone, code)) return { ok: true };
    return { ok: false, fieldErrors: { code: 'That code is wrong or has expired.' } };
  } catch (error) {
    if (!(error instanceof OtpUnavailableError)) throw error;
    console.error(error);
    return { ok: false, message: SMS_UNAVAILABLE };
  }
}

export async function registerUser(
  input: VerifiedRegisterInput,
): Promise<ActionResult<keyof VerifiedRegisterInput>> {
  const parsed = verifiedRegisterSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: firstFieldErrors(parsed.error) };
  const { name, phone, password, role, code } = parsed.data;

  const verification = await checkOtp(phone, code);
  if (!verification.ok) return verification;

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await prisma.user.create({ data: { name, phone, passwordHash, role } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return {
        ok: false,
        fieldErrors: { phone: 'You already have an account with this number. Log in or reset your password.' },
      };
    }
    throw error;
  }
  return { ok: true };
}

export async function resetPassword(input: ResetPasswordInput): Promise<ActionResult<keyof ResetPasswordInput>> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: firstFieldErrors(parsed.error) };
  const { phone, password, code } = parsed.data;

  const verification = await checkOtp(phone, code);
  if (!verification.ok) return verification;

  const passwordHash = await bcrypt.hash(password, 12);
  const { count } = await prisma.user.updateMany({
    where: { phone },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });
  if (count === 0) return { ok: false, fieldErrors: { phone: 'There is no account with this number.' } };
  return { ok: true };
}
