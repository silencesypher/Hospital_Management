// Allows the request only if the logged-in user has one of the given roles.
// Must be used AFTER requireAuth, because it reads req.user.
//
// Usage: router.get('/', requireAuth, requireRole('ADMIN'), handler)
//        router.get('/', requireAuth, requireRole('ADMIN', 'DOCTOR'), handler)
export function requireRole(...allowedRoles) {
  // requireRole is a "middleware factory": it returns a new middleware
  // that remembers allowedRoles
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      // 403 = we know who you are, but you're not allowed to do this
      return res.status(403).json({ error: 'You do not have permission to do this' });
    }
    next();
  };
}
