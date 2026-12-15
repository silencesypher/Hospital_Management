import bcrypt from 'bcryptjs';

// How much work bcrypt does per hash. Higher = slower = harder to crack.
// 10 takes roughly 50-100ms, a good balance for a web app.
const SALT_ROUNDS = 10;

// Turns a plain password into a hash that is safe to store in the database
export function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

// Checks a login attempt against the stored hash (returns true or false)
export function verifyPassword(plainPassword, hashedPassword) {
  return bcrypt.compare(plainPassword, hashedPassword);
}
