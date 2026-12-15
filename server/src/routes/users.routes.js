import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { hashPassword } from '../lib/password.js';
import { validateCreateUser, validateUpdateUser } from '../validators/user.validator.js';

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

// PATCH /api/users/:id  -> update name, role and/or isActive of one user
// ":id" is a route parameter: for /api/users/7, req.params.id is the string "7"
router.patch('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'User id must be a positive whole number' });
  }

  const { errors, data } = validateUpdateUser(req.body);
  if (errors) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  // Safety rule: an admin must not lock themselves out
  if (id === req.user.id && (data.isActive === false || (data.role && data.role !== 'ADMIN'))) {
    return res.status(400).json({ error: 'You cannot disable your own account or remove your own admin role' });
  }

  try {
    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, isActive: true, updatedAt: true },
    });
    res.json({ user });
  } catch (err) {
    // P2025 is Prisma's code for "record to update was not found"
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'User not found' });
    }
    throw err;
  }
});

export default router;
