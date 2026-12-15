-- CreateTable
CREATE TABLE "prescription_items" (
    "id" SERIAL NOT NULL,
    "visitNoteId" INTEGER NOT NULL,
    "medicine" TEXT NOT NULL,
    "dose" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "instructions" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prescription_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "prescription_items_visitNoteId_idx" ON "prescription_items"("visitNoteId");

-- AddForeignKey
ALTER TABLE "prescription_items" ADD CONSTRAINT "prescription_items_visitNoteId_fkey" FOREIGN KEY ("visitNoteId") REFERENCES "visit_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Added by hand: a CHECK constraint can look at the row's own columns, so the database itself
-- refuses a duration of 0, a negative number, or more than a year.
ALTER TABLE "prescription_items"
  ADD CONSTRAINT "prescription_items_duration_check" CHECK ("durationDays" BETWEEN 1 AND 365);
