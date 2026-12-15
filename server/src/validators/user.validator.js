import { Role } from '@prisma/client';

// Prisma generates the Role enum from schema.prisma, so this list never gets out of date
const ROLES = Object.values(Role); // ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'LAB_STAFF', 'PHARMACIST']

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // something@something.something

// Checks the body of "create user" requests.
// Returns { errors } if something is wrong, otherwise { data } with cleaned-up values.
export function validateCreateUser(body = {}) {
  const errors = {};

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role = body.role ?? 'RECEPTIONIST';

  if (!name) errors.name = 'Name is required';
  else if (name.length > 100) errors.name = 'Name must be at most 100 characters';

  if (!email) errors.email = 'Email is required';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Email is not valid';

  if (password.length < 8) errors.password = 'Password must be at least 8 characters';

  if (!ROLES.includes(role)) errors.role = `Role must be one of: ${ROLES.join(', ')}`;

  if (Object.keys(errors).length > 0) return { errors };
  return { data: { name, email, password, role } };
}

// Checks the body of "update user" requests.
// Every field is optional (PATCH = change only what is sent), but at least one is needed.
export function validateUpdateUser(body = {}) {
  const errors = {};
  const data = {};

  if (body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) errors.name = 'Name cannot be empty';
    else if (name.length > 100) errors.name = 'Name must be at most 100 characters';
    else data.name = name;
  }

  if (body.role !== undefined) {
    if (!ROLES.includes(body.role)) errors.role = `Role must be one of: ${ROLES.join(', ')}`;
    else data.role = body.role;
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') errors.isActive = 'isActive must be true or false';
    else data.isActive = body.isActive;
  }

  if (Object.keys(errors).length > 0) return { errors };
  if (Object.keys(data).length === 0) {
    return { errors: { body: 'Send at least one of: name, role, isActive' } };
  }
  return { data };
}
