import { rateLimit } from 'express-rate-limit';

// Login: at most 10 FAILED attempts per 15 minutes from one IP address.
// Without this, a script could try thousands of passwords a minute.
// Successful logins are not counted, so staff who log in many times a day are never blocked.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8', // tells the client how long to wait (RateLimit / Retry-After headers)
  legacyHeaders: false,
  message: { error: 'Too many failed login attempts. Please wait 15 minutes and try again.' },
});
