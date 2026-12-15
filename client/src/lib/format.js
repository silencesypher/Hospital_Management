// Small helpers for showing data nicely on screen

// Turns database enum values into readable text:
// "RECEPTIONIST" -> "Receptionist", "LAB_STAFF" -> "Lab staff", "FEMALE" -> "Female"
export function formatEnum(value) {
  const text = value.replaceAll('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Kept as its own name because many files already use it
export const formatRole = formatEnum;

// "2026-12-15T10:34:31.339Z" -> "15 Dec 2026" (in the user's own locale)
export function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// For date-only values like a birth date, stored as midnight UTC ("1990-04-12T00:00:00.000Z").
// timeZone "UTC" stops the date moving back a day for users west of UTC (e.g. in America).
export function formatDateOnly(isoString) {
  return new Date(isoString).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// Age from a birth date like "1990-04-12T00:00:00.000Z" -> "36 y"; babies -> "8 mo"
export function formatAge(dateOfBirth) {
  const birth = new Date(dateOfBirth);
  const today = new Date();
  // Birth dates are stored as midnight UTC, so read their parts in UTC
  let months =
    (today.getFullYear() - birth.getUTCFullYear()) * 12 + (today.getMonth() - birth.getUTCMonth());
  if (today.getDate() < birth.getUTCDate()) months -= 1; // birthday not reached this month yet
  return months < 12 ? `${months} mo` : `${Math.floor(months / 12)} y`;
}

// 1500 -> "₹1,500" (Indian digit grouping: 150000 -> "₹1,50,000"); 0 -> "Free"
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
export function formatFee(amount) {
  return amount === 0 ? 'Free' : rupees.format(amount);
}

// "2026-12-20T04:30:00.000Z" -> "10:00 am" in the user's own time zone
export function formatTime(isoString) {
  return new Date(isoString).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

// "2026-12-20" -> "Sunday, 20 December 2026" (a calendar day, no time zone shift)
export function formatDayLong(day) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// The roles a user can have (same list as the Role enum in server/prisma/schema.prisma)
export const ROLES = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'LAB_STAFF', 'PHARMACIST'];

// Same lists as the server (Gender enum in schema.prisma, BLOOD_GROUPS in patient.validator.js)
export const GENDERS = ['MALE', 'FEMALE', 'OTHER'];
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
