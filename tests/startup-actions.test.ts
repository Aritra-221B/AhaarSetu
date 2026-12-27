import { randomInt, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { registerUser, requestOtp, resetPassword } from '@/app/startup/actions';
import { sendOtp, verifyOtp } from '@/lib/otp';
import { prisma } from '@/lib/prisma';

const ip = `test-${randomUUID()}`;
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': ip }) }));
vi.mock('@/lib/otp', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/otp')>()),
  sendOtp: vi.fn(),
  verifyOtp: vi.fn(),
}));

const phones: string[] = [];
const newPhone = () => {
  const phone = `6${randomInt(1e8, 1e9)}`;
  phones.push(phone);
  return phone;
};
const details = (phone: string) => ({
  name: 'Test Farmer',
  phone,
  password: 'first-password',
  role: 'FARMER' as const,
  code: '123456',
});

beforeEach(() => {
  vi.mocked(sendOtp).mockReset().mockResolvedValue();
  vi.mocked(verifyOtp).mockReset().mockResolvedValue(true);
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { phone: { in: phones } } });
  await prisma.rateLimit.deleteMany({
    where: { OR: [{ key: { contains: ip } }, ...phones.map((phone) => ({ key: { endsWith: phone } }))] },
  });
});

it('creates no account when the code is wrong', async () => {
  const phone = newPhone();
  vi.mocked(verifyOtp).mockResolvedValue(false);
  const result = await registerUser(details(phone));
  expect(result).toMatchObject({ ok: false, fieldErrors: { code: expect.any(String) } });
  expect(await prisma.user.count({ where: { phone } })).toBe(0);
});

it('refuses to register an authority', async () => {
  const phone = newPhone();
  const result = await registerUser({ ...details(phone), role: 'AUTHORITY' as never });
  expect(result).toMatchObject({ ok: false, fieldErrors: { role: expect.any(String) } });
  expect(verifyOtp).not.toHaveBeenCalled();
});

it('answers code requests the same way for registered and unknown numbers', async () => {
  const registered = newPhone();
  expect(await registerUser(details(registered))).toEqual({ ok: true });
  expect(await requestOtp(registered)).toEqual(await requestOtp(newPhone()));
  expect(sendOtp).toHaveBeenCalledTimes(2);
});

it('limits how often a number is texted', async () => {
  const phone = newPhone();
  expect(await requestOtp(phone)).toEqual({ ok: true });
  expect(await requestOtp(phone)).toMatchObject({ ok: false });
  expect(sendOtp).toHaveBeenCalledTimes(1);
});

it('resets the password and invalidates existing sessions', async () => {
  const phone = newPhone();
  await registerUser(details(phone));
  expect(await resetPassword({ phone, password: 'second-password', code: '123456' })).toEqual({ ok: true });
  const user = await prisma.user.findUniqueOrThrow({ where: { phone } });
  expect(user.sessionVersion).toBe(1);
  expect(await bcrypt.compare('second-password', user.passwordHash)).toBe(true);
});

it('does not change the password when the code is wrong', async () => {
  const phone = newPhone();
  await registerUser(details(phone));
  vi.mocked(verifyOtp).mockResolvedValue(false);
  expect(await resetPassword({ phone, password: 'second-password', code: '123456' })).toMatchObject({ ok: false });
  const user = await prisma.user.findUniqueOrThrow({ where: { phone } });
  expect(user.sessionVersion).toBe(0);
  expect(await bcrypt.compare('first-password', user.passwordHash)).toBe(true);
});
