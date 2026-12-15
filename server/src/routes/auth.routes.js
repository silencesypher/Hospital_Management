import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { signToken } from '../lib/token.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { loginLimiter } from '../middleware/rateLimits.js';
import { validateChangePassword } from '../validators/auth.validator.js';

const router = Router();

// POST /api/auth/login
// Body: { "email": "...", "password": "..." }
// loginLimiter runs first and answers 429 (Too Many Requests) after too many failures
router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};

  // 400 = Bad Request: the client didn't send what we need
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await prisma.user.findUnique({
    where: { email: String(email).trim().toLowerCase() },
  });

  // Same message whether the email or the password is wrong,
  // so attackers can't find out which emails exist
  const passwordOk = user && (await verifyPassword(String(password), user.password));
  if (!passwordOk) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // 403 = Forbidden: we know who you are, but you're not allowed in
  if (!user.isActive) {
    return res.status(403).json({ error: 'This account has been disabled' });
  }

  res.json({
    token: signToken(user),
    // Never send the password hash back to the client
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

// GET /api/auth/me  (protected)
// requireAuth runs first; this handler only runs if the token is valid
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// PATCH /api/auth/password  (protected) -> change my own password
// Body: { "currentPassword": "...", "newPassword": "..." }
router.patch('/password', requireAuth, async (req, res) => {
  const { errors, data } = validateChangePassword(req.body);
  if (errors) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  // req.user has no password hash (requireAuth doesn't load it), so fetch it here
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { password: true },
  });

  // Ask for the current password, so someone using an unlocked computer
  // or a stolen token can't take over the account
  if (!(await verifyPassword(data.currentPassword, user.password))) {
    // 400, not 401: the user IS logged in, they just typed the wrong password
    return res.status(400).json({ error: 'Current password is incorrect' });
  }

  // increment: 1 makes every token made before now stop working (on all devices),
  // so someone who stole an old token is locked out by a password change
  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: { password: await hashPassword(data.newPassword), tokenVersion: { increment: 1 } },
    select: { id: true, role: true, tokenVersion: true },
  });

  // A fresh token, so the person who just changed their password stays logged in here
  res.json({ message: 'Password changed successfully', token: signToken(updated) });
});

export default router;
