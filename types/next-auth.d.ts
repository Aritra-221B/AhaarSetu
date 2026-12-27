import type { DefaultSession } from 'next-auth';
import type { UserRole } from '@/lib/roles';

declare module 'next-auth' {
  interface User {
    role: UserRole;
    sessionVersion: number;
  }

  interface Session {
    user: {
      id: string;
      role: UserRole;
    } & DefaultSession['user'];
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    id: string;
    role: UserRole;
    sessionVersion: number;
  }
}
