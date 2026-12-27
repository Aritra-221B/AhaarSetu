import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { nameSchema, passwordSchema, phoneSchema } from '../lib/validation/auth';

async function main() {
  const name = nameSchema.parse(process.env.AUTHORITY_NAME);
  const phone = phoneSchema.parse(process.env.AUTHORITY_PHONE);
  const password = passwordSchema.parse(process.env.AUTHORITY_PASSWORD);

  const prisma = new PrismaClient();
  try {
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing && existing.role !== 'AUTHORITY') {
      throw new Error(`${phone} already belongs to a ${existing.role.toLowerCase()} account; refusing to convert it.`);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.upsert({
      where: { phone },
      create: { name, phone, passwordHash, role: 'AUTHORITY' },
      update: { name, passwordHash, role: 'AUTHORITY', failedLoginCount: 0, lockedUntil: null },
    });
    console.log(`Authority account ready for ${user.phone}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
