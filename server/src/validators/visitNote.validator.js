// Longest text allowed in each field. Generous, but stops someone pasting a whole book.
const LIMITS = { symptoms: 2000, diagnosis: 500, advice: 2000 };

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Checks the body of "save visit note" requests.
// Returns { errors } or { data } ready to save with Prisma.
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

  if (Object.keys(errors).length > 0) return { errors };
  // An empty advice box is saved as null ("nothing written"), like other optional fields
  return { data: { symptoms, diagnosis, advice: advice || null } };
}
