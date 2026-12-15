import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateCreatePatient } from '../validators/patient.validator.js';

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

// POST /api/patients  -> register a new patient (front desk and admins only)
router.post('/', requireRole('ADMIN', 'RECEPTIONIST'), async (req, res) => {
  const { errors, data } = validateCreatePatient(req.body);
  if (errors) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  // patientNo is not sent: the database fills it in (next_patient_no())
  const patient = await prisma.patient.create({ data });
  res.status(201).json({ patient });
});

export default router;
