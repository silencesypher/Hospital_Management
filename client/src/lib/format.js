// Small helpers for showing data nicely on screen

// "RECEPTIONIST" -> "Receptionist", "LAB_STAFF" -> "Lab staff"
export function formatRole(role) {
  const text = role.replace('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "2026-12-15T10:34:31.339Z" -> "15 Dec 2026" (in the user's own locale)
export function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// The roles a user can have (same list as the Role enum in server/prisma/schema.prisma)
export const ROLES = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'LAB_STAFF', 'PHARMACIST'];
