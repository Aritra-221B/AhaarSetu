import { existsSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';
import { nameSchema, passwordSchema, phoneSchema } from '../lib/validation/auth';

async function main() {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const name = nameSchema.parse(process.env.AUTHORITY_NAME);
  const phone = phoneSchema.parse(process.env.AUTHORITY_PHONE);
  const password = passwordSchema.parse(process.env.AUTHORITY_PASSWORD);

  const prisma = new PrismaClient();
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    // Matching on role means a farmer or vet account is never converted, even if it signs up while this runs.
    const { count } = await prisma.user.updateMany({
      where: { phone, role: 'AUTHORITY' },
      data: { name, passwordHash, sessionVersion: { increment: 1 } },
    });
    if (count === 0) {
      await prisma.user.create({ data: { name, phone, passwordHash, role: 'AUTHORITY' } }).catch((error) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new Error(`${phone} already belongs to another account; refusing to convert it.`);
        }
        throw error;
      });
    }
    console.log(`Authority account ready for ${phone}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
