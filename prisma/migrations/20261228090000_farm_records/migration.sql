-- CreateEnum
CREATE TYPE "TreatmentReason" AS ENUM ('RESPIRATORY', 'DIGESTIVE', 'PREVENTIVE', 'OTHER');

-- CreateEnum
CREATE TYPE "InspectionOutcome" AS ENUM ('COMPLIANT', 'VIOLATION');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "farmLocation" TEXT,
ADD COLUMN     "farmName" TEXT,
ADD COLUMN     "farmState" TEXT,
ADD COLUMN     "vetId" TEXT;

-- CreateTable
CREATE TABLE "Animal" (
    "id" TEXT NOT NULL,
    "passportCode" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "species" TEXT NOT NULL,
    "breed" TEXT,
    "dateOfBirth" DATE,
    "weightKg" DOUBLE PRECISION,
    "nextCheckup" DATE,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Animal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Treatment" (
    "id" TEXT NOT NULL,
    "animalId" TEXT NOT NULL,
    "recordedById" TEXT,
    "recordedByName" TEXT NOT NULL,
    "medicine" TEXT NOT NULL,
    "dosage" TEXT NOT NULL,
    "reason" "TreatmentReason" NOT NULL,
    "administeredOn" DATE NOT NULL,
    "meatWithdrawalDays" INTEGER,
    "milkWithdrawalDays" INTEGER,
    "eggsWithdrawalDays" INTEGER,
    "costRupees" INTEGER,
    "notes" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Treatment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VetAlert" (
    "id" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "vetId" TEXT NOT NULL,
    "animalId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "response" TEXT,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VetAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inspection" (
    "id" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "officerId" TEXT,
    "scheduledFor" DATE NOT NULL,
    "outcome" "InspectionOutcome",
    "findings" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Inspection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Animal_passportCode_key" ON "Animal"("passportCode");

-- CreateIndex
CREATE INDEX "Animal_ownerId_idx" ON "Animal"("ownerId");

-- CreateIndex
CREATE INDEX "Treatment_animalId_administeredOn_idx" ON "Treatment"("animalId", "administeredOn");

-- CreateIndex
CREATE INDEX "Treatment_recordedById_idx" ON "Treatment"("recordedById");

-- CreateIndex
CREATE INDEX "Treatment_administeredOn_idx" ON "Treatment"("administeredOn");

-- CreateIndex
CREATE INDEX "VetAlert_farmerId_idx" ON "VetAlert"("farmerId");

-- CreateIndex
CREATE INDEX "VetAlert_vetId_respondedAt_idx" ON "VetAlert"("vetId", "respondedAt");

-- CreateIndex
CREATE INDEX "Inspection_farmerId_idx" ON "Inspection"("farmerId");

-- CreateIndex
CREATE INDEX "Inspection_outcome_scheduledFor_idx" ON "Inspection"("outcome", "scheduledFor");

-- CreateIndex
CREATE INDEX "User_vetId_idx" ON "User"("vetId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_vetId_fkey" FOREIGN KEY ("vetId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Animal" ADD CONSTRAINT "Animal_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Treatment" ADD CONSTRAINT "Treatment_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Treatment" ADD CONSTRAINT "Treatment_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VetAlert" ADD CONSTRAINT "VetAlert_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VetAlert" ADD CONSTRAINT "VetAlert_vetId_fkey" FOREIGN KEY ("vetId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VetAlert" ADD CONSTRAINT "VetAlert_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspection" ADD CONSTRAINT "Inspection_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

