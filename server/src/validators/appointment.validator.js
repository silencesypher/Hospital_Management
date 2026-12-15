export const SLOT_MINUTES = 15; // appointments start at :00, :15, :30 or :45
const MAX_DAYS_AHEAD = 180; // can't book more than ~6 months ahead
const MAX_RANGE_DAYS = 31; // a list request covers at most a month
const DAY_MS = 24 * 60 * 60 * 1000;

// An ISO date-time WITH a time zone: "2026-12-20T04:30:00.000Z" or "2026-12-20T10:00:00+05:30".
// Without a zone, "10:00" would mean different moments on different computers.
const DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

// Turns text into a Date, or null if it is not a valid date-time with a time zone
export function parseDateTime(value) {
  if (typeof value !== 'string' || !DATETIME_PATTERN.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// "5" or 5 -> 5; anything that is not a positive whole number -> null
function positiveId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Checks a booking request. Returns { errors } or { data }.
// Only the SHAPE is checked here; whether the patient and doctor exist is checked in the route.
export function validateCreateAppointment(body = {}) {
  const errors = {};

  const patientId = positiveId(body.patientId);
  const doctorId = positiveId(body.doctorId);
  const scheduledAt = parseDateTime(body.scheduledAt);
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

  if (!patientId) errors.patientId = 'Choose a patient';
  if (!doctorId) errors.doctorId = 'Choose a doctor';

  if (!body.scheduledAt) {
    errors.scheduledAt = 'Date and time are required';
  } else if (!scheduledAt) {
    errors.scheduledAt = 'Date and time must be a full date-time with a time zone';
  } else if (
    // Slot check works in any time zone, since all real zones are whole quarter-hours from UTC
    scheduledAt.getUTCMinutes() % SLOT_MINUTES !== 0 ||
    scheduledAt.getUTCSeconds() !== 0 ||
    scheduledAt.getUTCMilliseconds() !== 0
  ) {
    errors.scheduledAt = `Appointments start every ${SLOT_MINUTES} minutes (e.g. 10:00, 10:15, 10:30)`;
  } else if (scheduledAt <= new Date()) {
    errors.scheduledAt = 'Appointment time must be in the future';
  } else if (scheduledAt - new Date() > MAX_DAYS_AHEAD * DAY_MS) {
    errors.scheduledAt = `Appointments can be booked at most ${MAX_DAYS_AHEAD} days ahead`;
  }

  if (reason.length > 255) errors.reason = 'Reason must be at most 255 characters';

  if (Object.keys(errors).length > 0) return { errors };
  return { data: { patientId, doctorId, scheduledAt, reason: reason || null } };
}

// Checks the query of a list request: ?from=...&to=...&doctorId=...
// The CLIENT sends the start and end of "its" day, because only the browser knows
// the user's time zone. Returns { error } or { data }.
export function validateListQuery(query = {}) {
  const from = parseDateTime(query.from);
  const to = parseDateTime(query.to);

  if (!from || !to) return { error: '"from" and "to" must be date-times with a time zone' };
  if (to <= from) return { error: '"to" must be after "from"' };
  if (to - from > MAX_RANGE_DAYS * DAY_MS) return { error: `At most ${MAX_RANGE_DAYS} days at a time` };

  let doctorId = null;
  if (query.doctorId !== undefined && query.doctorId !== '') {
    doctorId = positiveId(query.doctorId);
    if (!doctorId) return { error: 'doctorId must be a positive whole number' };
  }

  return { data: { from, to, doctorId } };
}

// How early a doctor may mark a visit as completed (patients are sometimes seen a bit early)
export const COMPLETE_EARLY_MINUTES = 30;
