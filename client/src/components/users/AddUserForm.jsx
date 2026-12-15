import { useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { ROLES, formatRole } from '../../lib/format.js';

const EMPTY_FORM = { name: '', email: '', password: '', role: 'RECEPTIONIST' };

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200';

// One labelled field with its error message underneath
function Field({ label, id, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

// onCreated(user) is called after the API creates the user; onCancel closes the form
export default function AddUserForm({ onCreated, onCancel }) {
  // All fields in ONE state object instead of four separate useState calls
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({}); // e.g. { email: 'Email is not valid' }
  const [formError, setFormError] = useState(''); // errors not tied to one field
  const [saving, setSaving] = useState(false);

  // One change handler for every input: the input's "name" says which field to update
  function handleChange(event) {
    const { name, value } = event.target;
    // [name] is a "computed property name": { [name]: value } becomes e.g. { email: '...' }
    setForm({ ...form, [name]: value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setFormError('');
    setSaving(true);

    try {
      const data = await apiRequest('/users', { method: 'POST', body: form });
      setForm(EMPTY_FORM);
      onCreated(data.user);
    } catch (err) {
      if (err.details) {
        setFieldErrors(err.details); // 400 from our validator: one message per field
      } else if (err.status === 409) {
        setFieldErrors({ email: err.message }); // email already used
      } else {
        setFormError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    // noValidate: skip the browser's own checks so we see the server's messages
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-xl bg-white p-6 shadow">
      <h3 className="text-lg font-semibold text-slate-800">Add user</h3>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" id="name" error={fieldErrors.name}>
          <input id="name" name="name" value={form.name} onChange={handleChange} className={inputClass} />
        </Field>

        <Field label="Email" id="email" error={fieldErrors.email}>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            className={inputClass}
          />
        </Field>

        <Field label="Temporary password" id="password" error={fieldErrors.password}>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            className={inputClass}
          />
        </Field>

        <Field label="Role" id="role" error={fieldErrors.role}>
          <select id="role" name="role" value={form.role} onChange={handleChange} className={inputClass}>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {formatRole(role)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-700 disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Create user'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
