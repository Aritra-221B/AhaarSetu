import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { clientIp, consumeRateLimit, resetRateLimit } from '@/lib/rate-limit';
import { loginSchema } from '@/lib/validation/auth';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_PHONE_AND_IP = 5;
// High because mobile carriers put many users behind one IP address.
const MAX_ATTEMPTS_PER_IP = 100;
// Compared against when the phone number is unknown so response time doesn't reveal which numbers are registered.
const DUMMY_PASSWORD_HASH = '$2b$12$u5/mWyJmOapaaO6TsVNPtOymed0Rkf7zpI76.cfNDD1wfOnkJEHsy';

class RateLimitedError extends CredentialsSignin {
  code = 'rate_limited';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: { signIn: '/startup' },
  session: { strategy: 'jwt' },
  providers: [
    Credentials({
      credentials: {
        phone: { label: 'Mobile Number', type: 'tel' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(rawCredentials, request) {
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;
        const { phone, password } = parsed.data;

        const ip = clientIp(request.headers);
        const phoneAndIpKey = `login:${phone}:${ip}`;
        const allowed =
          (await consumeRateLimit({ key: `login:${ip}`, limit: MAX_ATTEMPTS_PER_IP, windowMs: LOGIN_WINDOW_MS })) &&
          (await consumeRateLimit({
            key: phoneAndIpKey,
            limit: MAX_ATTEMPTS_PER_PHONE_AND_IP,
            windowMs: LOGIN_WINDOW_MS,
          }));
        if (!allowed) throw new RateLimitedError();

        const user = await prisma.user.findUnique({ where: { phone } });
        const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
        if (!user || !passwordMatches) return null;

        await resetRateLimit(phoneAndIpKey);
        return { id: user.id, name: user.name, role: user.role, sessionVersion: user.sessionVersion };
      },
    }),
  ],
  callbacks: {
    authorized({ auth: session, request: { nextUrl } }) {
      const isLoggedIn = !!session?.user;
      if (nextUrl.pathname.startsWith('/dashboard')) return isLoggedIn;
      if (nextUrl.pathname === '/startup' && isLoggedIn) {
        return Response.redirect(new URL('/dashboard', nextUrl));
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion;
        return token;
      }
      const current = await prisma.user.findUnique({
        where: { id: token.id },
        select: { role: true, sessionVersion: true },
      });
      if (!current || current.sessionVersion !== token.sessionVersion) return null;
      token.role = current.role;
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      return session;
    },
  },
});
