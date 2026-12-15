import { prisma } from '../lib/prisma.js';
import { verifyToken } from '../lib/token.js';

// Put this in front of any route that needs a logged-in user.
// The client must send the header:  Authorization: Bearer <token>
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Login required' });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    // Fake, tampered with, or expired token
    return res.status(401).json({ error: 'Invalid or expired token, please log in again' });
  }

  // Load the user fresh from the database, so a disabled user or a role change
  // takes effect immediately instead of when the token expires
  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, name: true, email: true, role: true, isActive: true, tokenVersion: true },
  });

  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Account not found or disabled' });
  }

  // The password was changed after this token was made (tokens from before this rule have no "ver")
  if (payload.ver !== user.tokenVersion) {
    return res.status(401).json({ error: 'Your session has ended, please log in again' });
  }

  // Routes after this middleware can read the logged-in user from req.user
  // (tokenVersion is only needed for the check above, so it is left out)
  const { tokenVersion, ...publicUser } = user;
  req.user = publicUser;
  next();
}
