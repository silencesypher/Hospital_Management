import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

// Every route in this file needs a logged-in ADMIN.
// router.use(...) applies the middleware to all routes below it.
router.use(requireAuth, requireRole('ADMIN'));

// GET /api/users  -> list all staff users
router.get('/', async (req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
    orderBy: { createdAt: 'desc' }, // newest first
  });
  res.json({ users });
});

export default router;
