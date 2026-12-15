import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { noteInclude } from '../lib/noteInclude.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validatePatient } from '../validators/patient.validator.js';

const router = Router();

// Every patient route needs a logged-in user (any role)
router.use(requireAuth);

// GET /api/patients?search=ravi   -> newest patients first, optionally filtered
// Each word of the search must match the patient number, first name, last name or phone,
// so "ravi kumar" finds Ravi Kumar but not Ravi Sharma.
router.get('/', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const words = search.split(/\s+/).filter(Boolean);

  const patients = await prisma.patient.findMany({
    where: {
      AND: words.map((word) => ({
        OR: [
          { patientNo: { contains: word, mode: 'insensitive' } },
          { firstName: { contains: word, mode: 'insensitive' } },
          { lastName: { contains: word, mode: 'insensitive' } },
          { phone: { contains: word } },
        ],
      })),
    },
    orderBy: { createdAt: 'desc' },
    take: 50, // never send thousands of rows at once; paging comes later
  });

  res.json({ patients });
});

// GET /api/patients/P-00001  -> one patient, found by their patient number
// ":patientNo" is a URL parameter: Express puts whatever is in that spot into req.params.patientNo
router.get('/:patientNo', async (req, res) => {
  // Accept "p-00001" too, since staff may type the URL by hand
  const patientNo = req.params.patientNo.toUpperCase();

  // findUnique works here because patientNo is @unique in the schema
  const patient = await prisma.patient.findUnique({ where: { patientNo } });
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  res.json({ patient });
});

// GET /api/patients/P-00001/appointments  -> this patient's appointments, newest first
// Same roles as the appointments API. A doctor only sees visits with themselves.
// Visit notes are included only for people who may read them (the visit's doctor and admins);
// the front desk gets the visits without any medical details.
router.get('/:patientNo/appointments', requireRole('ADMIN', 'RECEPTIONIST', 'DOCTOR'), async (req, res) => {
  const patientNo = req.params.patientNo.toUpperCase();

  const patient = await prisma.patient.findUnique({ where: { patientNo }, select: { id: true } });
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  // Doctors here only get their own visits, so every note they receive is one they wrote
  const canReadNotes = ['ADMIN', 'DOCTOR'].includes(req.user.role);

  const appointments = await prisma.appointment.findMany({
    where: {
      patientId: patient.id,
      ...(req.user.role === 'DOCTOR' && { doctorId: req.user.id }),
    },
    include: {
      doctor: { select: { id: true, name: true } },
      // No "visitNote" key at all for others: not even whether a note exists
      ...(canReadNotes && { visitNote: { include: noteInclude } }),
    },
    orderBy: [{ scheduledAt: 'desc' }, { id: 'desc' }],
    take: 100, // plenty for one patient; paging can come later if ever needed
  });

  res.json({ appointments });
});

// POST /api/patients  -> register a new patient (front desk and admins only)
router.post('/', requireRole('ADMIN', 'RECEPTIONIST'), async (req, res) => {
  const { errors, data } = validatePatient(req.body);
  if (errors) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  // patientNo is not sent: the database fills it in (next_patient_no())
  const patient = await prisma.patient.create({ data });
  res.status(201).json({ patient });
});

// PATCH /api/patients/P-00001  -> change a patient's details (front desk and admins only)
// The edit form always sends every field, so the same validator as "register" is used:
// one set of rules for a patient, whether new or edited.
router.patch('/:patientNo', requireRole('ADMIN', 'RECEPTIONIST'), async (req, res) => {
  const patientNo = req.params.patientNo.toUpperCase();

  const { errors, data } = validatePatient(req.body);
  if (errors) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  try {
    // patientNo is not in "data", so it can never be changed
    const patient = await prisma.patient.update({ where: { patientNo }, data });
    res.json({ patient });
  } catch (err) {
    // P2025: no patient with that number
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Patient not found' });
    }
    throw err;
  }
});

export default router;
