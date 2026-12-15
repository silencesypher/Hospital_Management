-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- Patient numbers (added by hand: Prisma does not create sequences or functions)
-- The sequence hands out 1, 2, 3, ... and never reuses a number, even if a patient is deleted.
CREATE SEQUENCE "patient_no_seq" START 1;

-- next_patient_no() turns the next sequence number into text like "P-00001"
CREATE FUNCTION next_patient_no() RETURNS TEXT AS $$
  SELECT 'P-' || lpad(nextval('patient_no_seq')::text, 5, '0')
$$ LANGUAGE sql;

-- CreateTable
CREATE TABLE "patients" (
    "id" SERIAL NOT NULL,
    "patientNo" TEXT NOT NULL DEFAULT next_patient_no(),
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "dateOfBirth" DATE NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "address" TEXT,
    "bloodGroup" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "patients_patientNo_key" ON "patients"("patientNo");
