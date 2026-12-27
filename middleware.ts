export { auth as middleware } from './auth';

export const config = {
  matcher: ['/dashboard/:path*', '/startup'],
  // Session checks read the database through Prisma, which needs Node.js.
  runtime: 'nodejs',
};
