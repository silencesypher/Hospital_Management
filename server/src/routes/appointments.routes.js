import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateCreateAppointment, validateListQuery } from '../validators/appointment.validator.js';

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

export default router;
