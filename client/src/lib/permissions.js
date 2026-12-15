// Who may do what, in one place for the whole client.
// These only decide what the screen shows: the server checks the same rules with requireRole().

// Registering and editing patients: the front desk and admins (same as the patients API)
export function canManagePatients(user) {
  return ['ADMIN', 'RECEPTIONIST'].includes(user.role);
}

// Setting up doctor profiles (specialization, fee): admins only (same as the doctors API)
export function canManageDoctors(user) {
  return user.role === 'ADMIN';
}

// Booking appointments: the front desk and admins (same as the appointments API)
export function canBookAppointments(user) {
  return ['ADMIN', 'RECEPTIONIST'].includes(user.role);
}

// Seeing appointments (the Appointments page and a patient's history): everyone except lab staff
export function canViewAppointments(user) {
  return ['ADMIN', 'RECEPTIONIST', 'DOCTOR'].includes(user.role);
}
