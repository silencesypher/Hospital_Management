// Checks the body of "change my password" requests.
export function validateChangePassword(body = {}) {
  const errors = {};

  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  if (!currentPassword) errors.currentPassword = 'Current password is required';

  if (newPassword.length < 8) errors.newPassword = 'New password must be at least 8 characters';
  else if (newPassword === currentPassword) {
    errors.newPassword = 'New password must be different from the current one';
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { data: { currentPassword, newPassword } };
}
