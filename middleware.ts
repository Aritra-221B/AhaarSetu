import { auth } from './auth';

export const config = {
  matcher: ['/dashboard/:path*', '/startup'],
  // Session checks read the database through Prisma, which needs Node.js.
  runtime: 'nodejs',
};

export default auth;
