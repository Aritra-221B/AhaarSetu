import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { loginSchema } from '@/lib/validation/auth';
import { authConfig } from './auth.config';

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
// Compared against when the phone number is unknown so response time doesn't reveal which numbers are registered.
const DUMMY_PASSWORD_HASH = '$2b$12$u5/mWyJmOapaaO6TsVNPtOymed0Rkf7zpI76.cfNDD1wfOnkJEHsy';

class AccountLockedError extends CredentialsSignin {
  code = 'account_locked';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        phone: { label: 'Mobile Number', type: 'tel' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(rawCredentials) {
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;
        const { phone, password } = parsed.data;

        const user = await prisma.user.findUnique({ where: { phone } });
        if (!user) {
          await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
          return null;
        }

        if (user.lockedUntil && user.lockedUntil > new Date()) {
          throw new AccountLockedError();
        }

        const passwordMatches = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatches) {
          const updated = await prisma.user.update({
            where: { id: user.id },
            data: { failedLoginCount: { increment: 1 } },
          });
          if (updated.failedLoginCount >= MAX_FAILED_LOGINS) {
            await prisma.user.update({
              where: { id: user.id },
              data: { failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCKOUT_MS) },
            });
            throw new AccountLockedError();
          }
          return null;
        }

        if (user.failedLoginCount > 0 || user.lockedUntil) {
          await prisma.user.update({
            where: { id: user.id },
            data: { failedLoginCount: 0, lockedUntil: null },
          });
        }

        return { id: user.id, name: user.name, role: user.role };
      },
    }),
  ],
});
