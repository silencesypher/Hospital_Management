import { Gender } from '@prisma/client';

const GENDERS = Object.values(Gender); // ['MALE', 'FEMALE', 'OTHER']
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/; // YYYY-MM-DD, what <input type="date"> sends

// Trims text; turns "", null and non-strings into ""
function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Checks a "YYYY-MM-DD" birth date. Returns an error message, or null if it's fine.
function checkDateOfBirth(value) {
  if (!DATE_PATTERN.test(value)) return 'Date of birth must be in YYYY-MM-DD format';

  const date = new Date(`${value}T00:00:00Z`);
  // new Date('2025-02-31') silently becomes March 3rd, so compare it back to the input
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return 'Date of birth is not a real date';
  }
  if (date > new Date()) return 'Date of birth cannot be in the future';
  if (date.getUTCFullYear() < new Date().getUTCFullYear() - 130) {
    return 'Date of birth is too far in the past';
  }
  return null;
}

// Checks a full patient form, used both to register and to edit a patient.
// Returns { errors } or { data } ready to save with Prisma.
export function validatePatient(body = {}) {
  const errors = {};

  const firstName = text(body.firstName);
  const lastName = text(body.lastName);
  const gender = body.gender;
  const dateOfBirth = text(body.dateOfBirth);
  // Keep only digits and a leading "+": "+91 98765-43210" -> "+919876543210"
  const phone = text(body.phone).replace(/(?!^\+)[^\d]/g, '');
  const email = text(body.email).toLowerCase();
  const address = text(body.address);
  const bloodGroup = text(body.bloodGroup).toUpperCase();

  if (!firstName) errors.firstName = 'First name is required';
  else if (firstName.length > 50) errors.firstName = 'First name must be at most 50 characters';

  if (!lastName) errors.lastName = 'Last name is required';
  else if (lastName.length > 50) errors.lastName = 'Last name must be at most 50 characters';

  if (!gender) errors.gender = 'Gender is required';
  else if (!GENDERS.includes(gender)) errors.gender = `Gender must be one of: ${GENDERS.join(', ')}`;

  if (!dateOfBirth) errors.dateOfBirth = 'Date of birth is required';
  else {
    const dateError = checkDateOfBirth(dateOfBirth);
    if (dateError) errors.dateOfBirth = dateError;
  }

  const digits = phone.replace('+', '');
  if (!phone) errors.phone = 'Phone number is required';
  else if (digits.length < 7 || digits.length > 15) errors.phone = 'Phone number must have 7 to 15 digits';

  // Optional fields: only checked when filled in
  if (email && !EMAIL_PATTERN.test(email)) errors.email = 'Email is not valid';
  if (address.length > 255) errors.address = 'Address must be at most 255 characters';
  if (bloodGroup && !BLOOD_GROUPS.includes(bloodGroup)) {
    errors.bloodGroup = `Blood group must be one of: ${BLOOD_GROUPS.join(', ')}`;
  }

  if (Object.keys(errors).length > 0) return { errors };

  return {
    data: {
      firstName,
      lastName,
      gender,
      dateOfBirth: new Date(`${dateOfBirth}T00:00:00Z`),
      phone,
      // Empty optional fields are saved as NULL ("unknown"), not as ""
      email: email || null,
      address: address || null,
      bloodGroup: bloodGroup || null,
    },
  };
}
