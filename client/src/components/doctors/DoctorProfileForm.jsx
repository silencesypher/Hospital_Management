import { useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import Field, { inputClass } from '../ui/Field.jsx';

// Form values are always text; a missing profile starts empty
function profileToForm(profile) {
  return {
    specialization: profile?.specialization ?? '',
    qualification: profile?.qualification ?? '',
    // String(...) because inputs hold text: 500 -> "500"
    consultationFee: profile ? String(profile.consultationFee) : '',
  };
}

// Small form shown inside a doctor's card (admins only).
// onSaved(doctor) gets the updated doctor from the API; onCancel closes the form.
export default function DoctorProfileForm({ doctor, onSaved, onCancel }) {
  const [form, setForm] = useState(profileToForm(doctor.doctorProfile));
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
      // PUT sends the whole profile; the server creates or replaces it
      const data = await apiRequest(`/doctors/${doctor.id}/profile`, { method: 'PUT', body: form });
      onSaved(data.doctor);
    } catch (err) {
      if (err.details) setFieldErrors(err.details);
      else setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Each doctor card has its own form, so ids get the doctor id to stay unique on the page
  const id = (name) => `${name}-${doctor.id}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <Field label="Specialization" id={id('specialization')} error={fieldErrors.specialization}>
        <input
          id={id('specialization')}
          name="specialization"
          placeholder="e.g. Cardiology"
          value={form.specialization}
          onChange={handleChange}
          className={inputClass}
        />
      </Field>

      <Field label="Qualification" id={id('qualification')} error={fieldErrors.qualification}>
        <input
          id={id('qualification')}
          name="qualification"
          placeholder="e.g. MBBS, MD"
          value={form.qualification}
          onChange={handleChange}
          className={inputClass}
        />
      </Field>

      <Field label="Consultation fee (₹)" id={id('consultationFee')} error={fieldErrors.consultationFee}>
        {/* type="number" + step="1": the browser offers whole numbers; the server still checks */}
        <input
          id={id('consultationFee')}
          name="consultationFee"
          type="number"
          min="0"
          step="1"
          value={form.consultationFee}
          onChange={handleChange}
          className={inputClass}
        />
      </Field>

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save profile'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
