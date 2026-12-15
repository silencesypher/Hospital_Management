// Longest text allowed in each field. Generous, but stops someone pasting a whole book.
const LIMITS = { symptoms: 2000, diagnosis: 500, advice: 2000 };
const ITEM_LIMITS = { medicine: 100, dose: 50, frequency: 50, instructions: 200 };
const MAX_ITEMS = 20; // medicines on one prescription
const MAX_DURATION_DAYS = 365; // same limit as the CHECK constraint in the database

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Checks ONE medicine line. Error keys say which line, e.g. "items.1.durationDays"
// (lines count from 0), so the form can show each message under the right box.
function validateItem(item, index, errors) {
  const key = (field) => `items.${index}.${field}`;
  if (typeof item !== 'object' || item === null) {
    errors[key('medicine')] = 'Each medicine must be an object';
    return null;
  }

  const medicine = text(item.medicine);
  const dose = text(item.dose);
  const frequency = text(item.frequency);
  const instructions = text(item.instructions);
  // Forms send numbers as text ("3"), so accept both; "" is checked first because Number("") is 0
  const rawDays = item.durationDays;
  const isEmptyDays = rawDays === undefined || rawDays === null || String(rawDays).trim() === '';
  const durationDays = Number(rawDays);

  if (!medicine) errors[key('medicine')] = 'Medicine is required';
  else if (medicine.length > ITEM_LIMITS.medicine) errors[key('medicine')] = `At most ${ITEM_LIMITS.medicine} characters`;

  if (!dose) errors[key('dose')] = 'Dose is required';
  else if (dose.length > ITEM_LIMITS.dose) errors[key('dose')] = `At most ${ITEM_LIMITS.dose} characters`;

  if (!frequency) errors[key('frequency')] = 'Frequency is required';
  else if (frequency.length > ITEM_LIMITS.frequency) errors[key('frequency')] = `At most ${ITEM_LIMITS.frequency} characters`;

  if (isEmptyDays) errors[key('durationDays')] = 'Duration is required';
  else if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > MAX_DURATION_DAYS) {
    errors[key('durationDays')] = `Duration must be a whole number of days from 1 to ${MAX_DURATION_DAYS}`;
  }

  if (instructions.length > ITEM_LIMITS.instructions) errors[key('instructions')] = `At most ${ITEM_LIMITS.instructions} characters`;

  return { medicine, dose, frequency, durationDays, instructions: instructions || null };
}

// Checks the body of "save visit note" requests: the note and its list of medicines.
// Returns { errors } or { data: { note, items } } ready to save with Prisma.
export function validateVisitNote(body = {}) {
  const errors = {};

  const symptoms = text(body.symptoms);
  const diagnosis = text(body.diagnosis);
  const advice = text(body.advice);

  if (!symptoms) errors.symptoms = 'Symptoms are required';
  else if (symptoms.length > LIMITS.symptoms) errors.symptoms = `Symptoms must be at most ${LIMITS.symptoms} characters`;

  if (!diagnosis) errors.diagnosis = 'Diagnosis is required';
  else if (diagnosis.length > LIMITS.diagnosis) errors.diagnosis = `Diagnosis must be at most ${LIMITS.diagnosis} characters`;

  if (advice.length > LIMITS.advice) errors.advice = `Advice must be at most ${LIMITS.advice} characters`;

  // PUT sends the WHOLE note, so a missing list means "no medicines"
  const rawItems = body.items ?? [];
  let items = [];
  if (!Array.isArray(rawItems)) {
    errors.items = 'Medicines must be a list';
  } else if (rawItems.length > MAX_ITEMS) {
    errors.items = `At most ${MAX_ITEMS} medicines on one prescription`;
  } else {
    items = rawItems.map((item, index) => validateItem(item, index, errors));
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { data: { note: { symptoms, diagnosis, advice: advice || null }, items } };
}
