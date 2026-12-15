import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { verifyPassword } from '../lib/password.js';
import { signToken } from '../lib/token.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

// POST /api/auth/login
// Body: { "email": "...", "password": "..." }
router.post('/login', async (req, res) => {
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

export default router;
