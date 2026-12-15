import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateDoctorProfile } from '../validators/doctor.validator.js';

const router = Router();

router.use(requireAuth);

// The fields we send for a doctor: never the password hash
const doctorSelect = {
  id: true,
  name: true,
  email: true,
  doctorProfile: {
    select: { specialization: true, qualification: true, consultationFee: true },
  },
};

// GET /api/doctors  -> every active doctor, A to Z, with their profile (null if not set up yet)
// Any logged-in user: the front desk needs this list to book appointments
router.get('/', async (req, res) => {
  const doctors = await prisma.user.findMany({
    where: { role: 'DOCTOR', isActive: true },
    select: doctorSelect,
    orderBy: { name: 'asc' },
  });
  res.json({ doctors });
});

// PUT /api/doctors/5/profile  -> create the profile of doctor 5, or replace it if it exists
// PUT (not POST/PATCH) because the client sends the WHOLE profile and the result is the same
// no matter how many times it is sent ("idempotent")
router.put('/:userId/profile', requireRole('ADMIN'), async (req, res) => {
  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId) || userId < 1) {
    return res.status(400).json({ error: 'User id must be a positive whole number' });
  }

  const { errors, data } = validateDoctorProfile(req.body);
  if (errors) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  // The rule the database cannot check: only doctors get a doctor profile
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (user.role !== 'DOCTOR') {
    return res.status(400).json({ error: 'Only users with the Doctor role can have a doctor profile' });
  }

  // upsert = "update if it exists, otherwise insert", in one query
  await prisma.doctorProfile.upsert({
    where: { userId }, // allowed because userId is @unique
    create: { userId, ...data },
    update: data,
  });

  const doctor = await prisma.user.findUnique({ where: { id: userId }, select: doctorSelect });
  res.json({ doctor });
});

export default router;
