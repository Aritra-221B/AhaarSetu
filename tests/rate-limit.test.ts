import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { clientIp, consumeRateLimit, resetRateLimit } from '@/lib/rate-limit';

const prefix = `test:${randomUUID()}`;
afterAll(() => prisma.rateLimit.deleteMany({ where: { key: { startsWith: prefix } } }));

describe('consumeRateLimit', () => {
  it('allows exactly the limit under concurrent requests', async () => {
    const rule = { key: `${prefix}:a`, limit: 5, windowMs: 60_000 };
    const results = await Promise.all(Array.from({ length: 12 }, () => consumeRateLimit(rule)));
    expect(results.filter(Boolean)).toHaveLength(5);

    await resetRateLimit(rule.key);
    expect(await consumeRateLimit(rule)).toBe(true);
  });

  it('starts again after the window', async () => {
    const rule = { key: `${prefix}:b`, limit: 1, windowMs: 60_000 };
    expect(await consumeRateLimit(rule)).toBe(true);
    expect(await consumeRateLimit(rule)).toBe(false);
    await prisma.rateLimit.update({ where: { key: rule.key }, data: { expiresAt: new Date(Date.now() - 1) } });
    expect(await consumeRateLimit(rule)).toBe(true);
  });
});

describe('clientIp', () => {
  it.each([
    ['203.0.113.7, 10.0.0.1', '203.0.113.7'],
    ['::ffff:203.0.113.7', '203.0.113.7'],
    ['2001:DB8:1:2:3:4:5:6', '2001:db8:1:2'],
    ['2001:db8::1', '2001:db8:0:0'],
    ['2001::5:1:2:3:4', '2001:0:0:5'],
  ])('%s -> %s', (header, expected) => {
    expect(clientIp(new Headers({ 'x-forwarded-for': header }))).toBe(expected);
  });
});
