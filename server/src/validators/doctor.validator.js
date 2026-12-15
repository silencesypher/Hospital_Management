const MAX_FEE = 100000; // a sanity limit, in whole rupees

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Checks the body of "save doctor profile" requests.
// Returns { errors } or { data } ready to save with Prisma.
export function validateDoctorProfile(body = {}) {
  const errors = {};

  const specialization = text(body.specialization);
  const qualification = text(body.qualification);
  // Forms send numbers as text ("500"), so accept both 500 and "500".
  // Number("") is 0, so an empty value is checked separately first.
  const rawFee = body.consultationFee;
  const isEmptyFee = rawFee === undefined || rawFee === null || String(rawFee).trim() === '';
  const consultationFee = Number(rawFee);

  if (!specialization) errors.specialization = 'Specialization is required';
  else if (specialization.length > 100) errors.specialization = 'Specialization must be at most 100 characters';

  if (!qualification) errors.qualification = 'Qualification is required';
  else if (qualification.length > 100) errors.qualification = 'Qualification must be at most 100 characters';

  if (isEmptyFee) {
    errors.consultationFee = 'Consultation fee is required';
  } else if (!Number.isInteger(consultationFee) || consultationFee < 0 || consultationFee > MAX_FEE) {
    errors.consultationFee = `Consultation fee must be a whole number of rupees from 0 to ${MAX_FEE}`;
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { data: { specialization, qualification, consultationFee } };
}
