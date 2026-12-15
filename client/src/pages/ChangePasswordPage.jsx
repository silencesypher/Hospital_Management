import { useState } from 'react';
import { apiRequest } from '../lib/api.js';
import { saveToken } from '../lib/auth.js';
import Field, { inputClass } from '../components/ui/Field.jsx';

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };

// Any logged-in user can change their own password here
export default function ChangePasswordPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setFormError('');
    setSuccess('');

    // Check in the browser first: the server never sees "confirmPassword",
    // so only the browser can catch a typo between the two new-password boxes
    if (form.newPassword !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: 'The two new passwords do not match' });
      return;
    }

    setSaving(true);
    try {
      // Send only what the API expects (not confirmPassword)
      const data = await apiRequest('/auth/password', {
        method: 'PATCH',
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      // The change ended every older login, including this one, so keep the new token
      saveToken(data.token);
      setForm(EMPTY_FORM);
      setSuccess(data.message);
    } catch (err) {
      if (err.details) {
        setFieldErrors(err.details);
      } else if (err.status === 400) {
        // "Current password is incorrect"
        setFieldErrors({ currentPassword: err.message });
      } else {
        setFormError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-md space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">Change password</h2>
        <p className="text-sm text-slate-500">Use at least 8 characters.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-xl bg-white p-6 shadow">
        <Field label="Current password" id="currentPassword" error={fieldErrors.currentPassword}>
          <input
            id="currentPassword"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={handleChange}
            className={inputClass}
          />
        </Field>

        <Field label="New password" id="newPassword" error={fieldErrors.newPassword}>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            value={form.newPassword}
            onChange={handleChange}
            className={inputClass}
          />
        </Field>

        <Field label="Confirm new password" id="confirmPassword" error={fieldErrors.confirmPassword}>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange}
            className={inputClass}
          />
        </Field>

        {formError && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </p>
        )}
        {success && (
          <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-700 disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Change password'}
        </button>
      </form>
    </div>
  );
}
