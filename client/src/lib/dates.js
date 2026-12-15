// Working with calendar days in the USER'S time zone.
// A "day" here is text like "2026-12-20", which is what <input type="date"> uses.

// Date object -> "2026-12-20" using the local calendar (not UTC)
function toDayString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// "2026-12-20" -> local midnight at the start of that day
function startOfDay(day) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date); // months count from 0 in JavaScript
}

// Today, e.g. "2026-12-15". (toISOString() would give the UTC date, which differs
// from the local date for part of every day in India.)
export function todayLocal() {
  return toDayString(new Date());
}

// "2026-12-20" + 1 -> "2026-12-21"; also crosses months and years correctly
export function addDays(day, amount) {
  const date = startOfDay(day);
  date.setDate(date.getDate() + amount);
  return toDayString(date);
}

// Is this a real "YYYY-MM-DD" day? (rejects "2026-02-31", "hello", "")
export function isValidDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && toDayString(startOfDay(value)) === value;
}

// The moments a local day starts and ends, as UTC text for the API.
// In India "2026-12-20" -> from "2026-12-19T18:30:00.000Z" to "2026-12-20T18:30:00.000Z"
export function dayRange(day) {
  return {
    from: startOfDay(day).toISOString(),
    to: startOfDay(addDays(day, 1)).toISOString(),
  };
}

// ISO time from the API -> the local day it falls on: "2026-12-20T04:30:00Z" -> "2026-12-20" (India)
export function dayOf(isoString) {
  return toDayString(new Date(isoString));
}

// A day plus a clock time, both local -> Date. ("2026-12-20", "10:00") -> 10 am local time
export function localDateTime(day, time) {
  const [hours, minutes] = time.split(':').map(Number);
  const date = startOfDay(day);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

// Clinic opening hours, in 15-minute slots: ["09:00", "09:15", ... "17:45"]
export const OPENING_HOUR = 9;
export const CLOSING_HOUR = 18;
export const SLOT_MINUTES = 15; // must match the server (appointment.validator.js)

export function daySlots() {
  const slots = [];
  for (let minutes = OPENING_HOUR * 60; minutes < CLOSING_HOUR * 60; minutes += SLOT_MINUTES) {
    const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
    const mm = String(minutes % 60).padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}
