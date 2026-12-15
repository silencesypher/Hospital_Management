import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { hashPassword } from '../lib/password.js';
import { validateCreateUser } from '../validators/user.validator.js';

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

// POST /api/users  -> create a new staff user
// Body: { "name", "email", "password", "role" (optional, default RECEPTIONIST) }
router.post('/', async (req, res) => {
  const { errors, data } = validateCreateUser(req.body);
  if (errors) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  try {
    const user = await prisma.user.create({
      data: { ...data, password: await hashPassword(data.password) },
      select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
    });
    // 201 = Created
    res.status(201).json({ user });
  } catch (err) {
    // P2002 is Prisma's code for "unique constraint failed" (here: email already used)
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'A user with this email already exists' });
    }
    throw err; // anything else is unexpected -> errorHandler returns 500
  }
});

export default router;
