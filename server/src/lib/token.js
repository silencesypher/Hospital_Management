import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

// Stop the server at startup if the secret is missing, instead of failing on the first login
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is missing. Add it to your .env file.');
}

// Creates a signed token that proves who the user is.
// Only put non-secret data in the payload: anyone holding the token can read it.
export function signToken(user) {
  // "sub" (subject) is the standard JWT field for "who this token is about"; it must be a string.
  // "ver" is the user's tokenVersion right now; requireAuth rejects the token once it changes.
  return jwt.sign({ sub: String(user.id), role: user.role, ver: user.tokenVersion }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

// Checks the signature and expiry of a token and returns its payload.
// Throws an error if the token is fake, tampered with, or expired.
export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}
