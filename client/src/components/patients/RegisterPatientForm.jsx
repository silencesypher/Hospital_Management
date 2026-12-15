import { useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { BLOOD_GROUPS, GENDERS, formatEnum } from '../../lib/format.js';
import Field, { inputClass } from '../ui/Field.jsx';

// Gender and blood group start empty, so staff must pick one on purpose
const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  gender: '',
  dateOfBirth: '',
  phone: '',
  email: '',
  address: '',
  bloodGroup: '',
};

// Today's date as "YYYY-MM-DD" in the user's own time zone, for the date picker's max.
// (toISOString() would give the UTC date, which can be "tomorrow" late at night in India.)
function todayLocal() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// onRegistered(patient) is called after the API saves the patient; onCancel closes the form
export default function RegisterPatientForm({ onRegistered, onCancel }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setFormError('');
    setSaving(true);

    try {
      const data = await apiRequest('/patients', { method: 'POST', body: form });
      setForm(EMPTY_FORM);
      onRegistered(data.patient);
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      else setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-xl bg-white p-6 shadow">
      <div>
        <h3 className="text-lg font-semibold text-slate-800">Register patient</h3>
        <p className="text-sm text-slate-500">
          Fields marked * are required. The patient number is given automatically.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name *" id="firstName" error={fieldErrors.firstName}>
          <input id="firstName" name="firstName" value={form.firstName} onChange={handleChange} className={inputClass} />
        </Field>

        <Field label="Last name *" id="lastName" error={fieldErrors.lastName}>
          <input id="lastName" name="lastName" value={form.lastName} onChange={handleChange} className={inputClass} />
        </Field>

        <Field label="Gender *" id="gender" error={fieldErrors.gender}>
          <select id="gender" name="gender" value={form.gender} onChange={handleChange} className={inputClass}>
            <option value="">Select…</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {formatEnum(g)}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Date of birth *" id="dateOfBirth" error={fieldErrors.dateOfBirth}>
          {/* type="date" shows a calendar and always sends "YYYY-MM-DD", the format our API expects */}
          <input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            max={todayLocal()}
            value={form.dateOfBirth}
            onChange={handleChange}
            className={inputClass}
          />
        </Field>

        <Field label="Phone *" id="phone" error={fieldErrors.phone}>
          {/* type="tel" opens the number keypad on phones */}
          <input id="phone" name="phone" type="tel" value={form.phone} onChange={handleChange} className={inputClass} />
        </Field>

        <Field label="Email" id="email" error={fieldErrors.email}>
          <input id="email" name="email" type="email" value={form.email} onChange={handleChange} className={inputClass} />
        </Field>

        <Field label="Blood group" id="bloodGroup" error={fieldErrors.bloodGroup}>
          <select id="bloodGroup" name="bloodGroup" value={form.bloodGroup} onChange={handleChange} className={inputClass}>
            <option value="">Unknown</option>
            {BLOOD_GROUPS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>

        {/* sm:col-span-2 makes the address box use the full width of the grid */}
        <div className="sm:col-span-2">
          <Field label="Address" id="address" error={fieldErrors.address}>
            <textarea
              id="address"
              name="address"
              rows={2}
              value={form.address}
              onChange={handleChange}
              className={inputClass}
            />
          </Field>
        </div>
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
          {saving ? 'Saving…' : 'Register patient'}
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
