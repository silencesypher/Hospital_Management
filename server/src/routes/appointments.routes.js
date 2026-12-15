import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { noteInclude } from '../lib/noteInclude.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  COMPLETE_EARLY_MINUTES,
  validateCreateAppointment,
  validateListQuery,
} from '../validators/appointment.validator.js';
import { validateVisitNote } from '../validators/visitNote.validator.js';

const router = Router();

// Appointments are for the front desk, admins and doctors
router.use(requireAuth, requireRole('ADMIN', 'RECEPTIONIST', 'DOCTOR'));

// What we send back for each appointment: just enough of the patient and doctor to show a list
const appointmentInclude = {
  patient: { select: { id: true, patientNo: true, firstName: true, lastName: true } },
  doctor: { select: { id: true, name: true } },
};

// GET /api/appointments?from=2026-12-19T18:30:00Z&to=2026-12-20T18:30:00Z&doctorId=5
// Appointments in that time range, earliest first. Doctors only ever get their own.
router.get('/', async (req, res) => {
  const { error, data } = validateListQuery(req.query);
  if (error) {
    return res.status(400).json({ error });
  }

  // A doctor's own id always wins over any ?doctorId= in the URL
  const doctorId = req.user.role === 'DOCTOR' ? req.user.id : data.doctorId;

  const appointments = await prisma.appointment.findMany({
    where: {
      scheduledAt: { gte: data.from, lt: data.to }, // from <= time < to
      ...(doctorId && { doctorId }), // only add the filter when there is one
    },
    include: appointmentInclude,
    orderBy: [{ scheduledAt: 'asc' }, { id: 'asc' }],
  });

  res.json({ appointments });
});

// POST /api/appointments  -> book an appointment (front desk and admins)
router.post('/', requireRole('ADMIN', 'RECEPTIONIST'), async (req, res) => {
  const { errors, data } = validateCreateAppointment(req.body);
  if (errors) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  // Rules that need the database. Both lookups run at the same time with Promise.all.
  const [patient, doctor] = await Promise.all([
    prisma.patient.findUnique({ where: { id: data.patientId }, select: { id: true } }),
    prisma.user.findUnique({
      where: { id: data.doctorId },
      select: { role: true, isActive: true, doctorProfile: { select: { id: true } } },
    }),
  ]);

  const details = {};
  if (!patient) details.patientId = 'Patient not found';
  if (!doctor || doctor.role !== 'DOCTOR' || !doctor.isActive) {
    details.doctorId = 'Doctor not found or not active';
  } else if (!doctor.doctorProfile) {
    details.doctorId = "This doctor's profile is not set up yet";
  }
  if (Object.keys(details).length > 0) {
    return res.status(400).json({ error: 'Validation failed', details });
  }

  try {
    const appointment = await prisma.appointment.create({ data, include: appointmentInclude });
    res.status(201).json({ appointment });
  } catch (err) {
    // P2002 here comes from the "no double-booking" index in the database
    if (err.code === 'P2002') {
      return res.status(409).json({
        error: 'This doctor already has an appointment at that time',
        details: { scheduledAt: 'This time slot is already booked for this doctor' },
      });
    }
    throw err;
  }
});

// Who may move an appointment to each status
const STATUS_ROLES = {
  COMPLETED: ['DOCTOR'], // only the doctor who saw the patient
  CANCELLED: ['ADMIN', 'RECEPTIONIST'], // the front desk handles cancellations
};

// PATCH /api/appointments/12/status   body: { "status": "COMPLETED" }  or  { "status": "CANCELLED" }
// Allowed changes: SCHEDULED -> COMPLETED and SCHEDULED -> CANCELLED. Nothing else.
router.patch('/:id/status', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Appointment id must be a positive whole number' });
  }

  const { status } = req.body ?? {};
  if (!Object.hasOwn(STATUS_ROLES, status)) {
    return res.status(400).json({ error: 'Status must be COMPLETED or CANCELLED' });
  }
  if (!STATUS_ROLES[status].includes(req.user.role)) {
    return res.status(403).json({ error: 'You do not have permission to do this' });
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: { doctorId: true, status: true, scheduledAt: true },
  });
  // A doctor gets "not found" for other doctors' appointments, so ids can't be used to peek
  if (!appointment || (req.user.role === 'DOCTOR' && appointment.doctorId !== req.user.id)) {
    return res.status(404).json({ error: 'Appointment not found' });
  }
  if (appointment.status !== 'SCHEDULED') {
    return res.status(409).json({ error: `This appointment is already ${appointment.status.toLowerCase()}` });
  }
  if (status === 'COMPLETED') {
    const earliest = appointment.scheduledAt.getTime() - COMPLETE_EARLY_MINUTES * 60 * 1000;
    if (Date.now() < earliest) {
      return res.status(400).json({ error: 'An appointment cannot be completed before it starts' });
    }
  }

  // Change it ONLY IF it is still SCHEDULED. If someone else changed it a moment ago
  // (between our check above and now), nothing matches and count is 0.
  const { count } = await prisma.appointment.updateMany({
    where: { id, status: 'SCHEDULED' },
    data: { status },
  });
  if (count === 0) {
    return res.status(409).json({ error: 'This appointment was just changed by someone else. Reload and try again.' });
  }

  const updated = await prisma.appointment.findUnique({ where: { id }, include: appointmentInclude });
  res.json({ appointment: updated });
});

// ---------- Visit notes: what the doctor wrote about one visit ----------

// Finds the appointment for a note request, or sends the error and returns null.
// A doctor only "finds" their own appointments: others get 404, so ids can't be used to peek.
async function findAppointmentForNote(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'Appointment id must be a positive whole number' });
    return null;
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    select: { id: true, doctorId: true, status: true },
  });
  if (!appointment || (req.user.role === 'DOCTOR' && appointment.doctorId !== req.user.id)) {
    res.status(404).json({ error: 'Appointment not found' });
    return null;
  }
  return appointment;
}

// GET /api/appointments/12/note  -> { note } (note is null if nothing is written yet)
// Medical notes are private: the visit's own doctor and admins only, not the front desk.
router.get('/:id/note', requireRole('ADMIN', 'DOCTOR'), async (req, res) => {
  const appointment = await findAppointmentForNote(req, res);
  if (!appointment) return;

  const note = await prisma.visitNote.findUnique({
    where: { appointmentId: appointment.id },
    include: noteInclude,
  });
  res.json({ note });
});

// PUT /api/appointments/12/note
//   body: { symptoms, diagnosis, advice, items: [{ medicine, dose, frequency, durationDays, instructions }] }
// Writes the note and its medicines, or replaces them if they exist. Only the visit's own doctor, and only after the visit.
// PUT (not POST) because sending the same note twice leaves the same result: one note.
router.put('/:id/note', requireRole('DOCTOR'), async (req, res) => {
  const appointment = await findAppointmentForNote(req, res);
  if (!appointment) return;

  // The rule the database can't enforce (Step 43): notes only for completed visits
  if (appointment.status === 'CANCELLED') {
    return res.status(409).json({ error: 'Notes cannot be written for a cancelled appointment' });
  }
  if (appointment.status !== 'COMPLETED') {
    return res.status(409).json({ error: 'Mark the appointment as completed before writing notes' });
  }

  const { errors, data } = validateVisitNote(req.body);
  if (errors) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  // One transaction: the note and its medicine list are saved together, or not at all.
  // The callback gets "tx", a Prisma client whose queries all belong to this transaction.
  const note = await prisma.$transaction(async (tx) => {
    // Create the note if there is none, otherwise update it. This also LOCKS the note's row
    // until the transaction ends, so two saves of the same note wait for each other
    // instead of mixing their medicine lists.
    const saved = await tx.visitNote.upsert({
      where: { appointmentId: appointment.id },
      create: { appointmentId: appointment.id, ...data.note },
      update: data.note,
    });

    // The list is replaced as a whole: simpler and safer than working out which lines changed
    await tx.prescriptionItem.deleteMany({ where: { visitNoteId: saved.id } });
    if (data.items.length > 0) {
      await tx.prescriptionItem.createMany({
        data: data.items.map((item) => ({ visitNoteId: saved.id, ...item })),
      });
    }

    return tx.visitNote.findUnique({ where: { id: saved.id }, include: noteInclude });
  });
  res.json({ note });
});

export default router;
