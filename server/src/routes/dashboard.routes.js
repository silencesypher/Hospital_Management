import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validateListQuery } from '../validators/appointment.validator.js';

const router = Router();

router.use(requireAuth);

// Appointments in a time range, counted by status:
// { SCHEDULED: 3, COMPLETED: 1, CANCELLED: 0 }  (every status is always there, even when 0)
async function countByStatus(where) {
  // groupBy asks the database to count; no appointments are sent back to us
  const groups = await prisma.appointment.groupBy({ by: ['status'], where, _count: true });

  const counts = { SCHEDULED: 0, COMPLETED: 0, CANCELLED: 0 };
  for (const group of groups) counts[group.status] = group._count;
  return counts;
}

// GET /api/dashboard?from=2026-12-14T18:30:00Z&to=2026-12-15T18:30:00Z
// "from" and "to" are the start and end of TODAY in the user's time zone (only the browser knows it).
// What comes back depends on who is asking.
router.get('/', async (req, res) => {
  const { error, data } = validateListQuery(req.query);
  if (error) {
    return res.status(400).json({ error });
  }
  const today = { gte: data.from, lt: data.to };
  const { role, id } = req.user;

  if (role === 'DOCTOR') {
    // A doctor's own day: their counts and who is next.
    // Promise.all runs both queries at the same time instead of one after the other.
    const [appointmentsToday, nextAppointment] = await Promise.all([
      countByStatus({ doctorId: id, scheduledAt: today }),
      prisma.appointment.findFirst({
        where: { doctorId: id, status: 'SCHEDULED', scheduledAt: { gte: new Date() } },
        orderBy: { scheduledAt: 'asc' },
        include: { patient: { select: { patientNo: true, firstName: true, lastName: true } } },
      }),
    ]);
    return res.json({ appointmentsToday, nextAppointment });
  }

  if (role === 'ADMIN' || role === 'RECEPTIONIST') {
    const [appointmentsToday, patientsToday, totalPatients, activeDoctors] = await Promise.all([
      countByStatus({ scheduledAt: today }),
      prisma.patient.count({ where: { createdAt: today } }),
      prisma.patient.count(),
      prisma.user.count({ where: { role: 'DOCTOR', isActive: true } }),
    ]);
    return res.json({ appointmentsToday, patientsToday, totalPatients, activeDoctors });
  }

  // Lab staff: no lab module yet, so just the patient total for now
  const totalPatients = await prisma.patient.count();
  res.json({ totalPatients });
});

export default router;
