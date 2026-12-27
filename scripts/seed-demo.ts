import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { addDays, toDate, today } from '../lib/dates';
import { newPassportCode } from '../lib/passport-code';

const PASSWORD = 'demo-password';

/** Replaces the three demo accounts and their records. Refuses to touch anything but a local database. */
async function main() {
  const host = new URL(process.env.DATABASE_URL ?? '').hostname;
  if (!['localhost', '127.0.0.1'].includes(host)) throw new Error('Demo data can only be added to a local database.');

  const prisma = new PrismaClient();
  try {
    const passwordHash = await bcrypt.hash(PASSWORD, 10);
    const ago = (days: number) => toDate(addDays(today(), -days));
    const [farmerPhone, vetPhone, authorityPhone] = ['9000000001', '9000000002', '9000000003'];
    await prisma.user.deleteMany({ where: { phone: { in: [farmerPhone, vetPhone, authorityPhone] } } });

    const vet = await prisma.user.create({
      data: { name: 'Demo Vet', phone: vetPhone, passwordHash, role: 'VETERINARIAN' },
    });
    const officer = await prisma.user.create({
      data: { name: 'Demo Officer', phone: authorityPhone, passwordHash, role: 'AUTHORITY' },
    });
    const farmer = await prisma.user.create({
      data: {
        name: 'Demo Farmer',
        phone: farmerPhone,
        passwordHash,
        role: 'FARMER',
        farmName: 'Demo Dairy',
        farmState: 'Telangana',
        farmLocation: 'Kothur',
        vetId: vet.id,
      },
    });
    const byVet = { recordedById: vet.id, recordedByName: 'Demo Vet (vet)' };
    const byFarmer = { recordedById: farmer.id, recordedByName: 'Demo Farmer (farmer)' };
    const animal = (name: string, species: string, breed: string, age: number, checkup: number) => ({
      ownerId: farmer.id,
      passportCode: newPassportCode(),
      name,
      species,
      breed,
      dateOfBirth: ago(age),
      nextCheckup: ago(-checkup),
    });

    await prisma.animal.create({
      data: {
        ...animal('Lakshmi', 'Cattle', 'Gir', 1300, 5),
        weightKg: 410,
        treatments: {
          create: [
            { ...byVet, medicine: 'Amoxicillin', dosage: '10 ml', reason: 'RESPIRATORY', administeredOn: ago(6), costRupees: 450 },
            { ...byFarmer, medicine: 'Albendazole', dosage: '15 ml', reason: 'PREVENTIVE', administeredOn: ago(70), costRupees: 120 },
          ],
        },
        alerts: { create: { farmerId: farmer.id, vetId: vet.id, message: 'She is eating less since the last injection.' } },
      },
    });
    await prisma.animal.create({
      data: {
        ...animal('Moti', 'Goat', 'Jamunapari', 700, 30),
        weightKg: 38,
        treatments: {
          create: { ...byVet, medicine: 'Ivermectin', dosage: '2 ml', reason: 'PREVENTIVE', administeredOn: ago(40), costRupees: 90 },
        },
      },
    });
    await prisma.animal.create({
      data: {
        ...animal('Layer flock A', 'Poultry', 'White Leghorn', 300, 14),
        treatments: {
          create: { ...byFarmer, medicine: 'Neomycin', dosage: '1 g/l water', reason: 'DIGESTIVE', administeredOn: ago(33), costRupees: 300 },
        },
      },
    });
    await prisma.inspection.create({ data: { farmerId: farmer.id, officerId: officer.id, scheduledFor: ago(1) } });
    console.log(`Demo accounts (password "${PASSWORD}"): farmer ${farmerPhone}, vet ${vetPhone}, authority ${authorityPhone}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
