import { prisma } from '@/lib/prisma';

export interface RateLimitRule {
  key: string;
  limit: number;
  windowMs: number;
}

/** Counts one attempt against the rule. Returns false once the limit for the current window is exceeded. */
export async function consumeRateLimit({ key, limit, windowMs }: RateLimitRule): Promise<boolean> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowMs);

  // A single statement, so concurrent requests can't slip past the limit.
  const [{ count }] = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "expiresAt")
    VALUES (${key}, 1, ${expiresAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."expiresAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "expiresAt" = CASE WHEN "RateLimit"."expiresAt" <= ${now} THEN ${expiresAt} ELSE "RateLimit"."expiresAt" END
    RETURNING "count"`;

  if (Math.random() < 0.01) {
    await prisma.rateLimit.deleteMany({ where: { expiresAt: { lte: now } } });
  }

  return count <= limit;
}

export async function resetRateLimit(key: string): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { key } });
}

export function clientIp(headers: Headers): string {
  const ip = (headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown').replace(/^::ffff:/i, '');
  if (!ip.includes(':')) return ip;
  // One IPv6 customer usually controls a whole /64, so limit by that prefix.
  const [head, tail = []] = ip.split('::').map((part) => part.split(':').filter(Boolean));
  const zeros = Array<string>(Math.max(0, 8 - head.length - tail.length)).fill('0');
  return [...head, ...zeros, ...tail].slice(0, 4).join(':').toLowerCase();
}
