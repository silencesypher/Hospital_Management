import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { daySlots, localDateTime, todayLocal } from '../../lib/dates.js';
import { formatFee, formatTime } from '../../lib/format.js';
import Field, { inputClass } from '../ui/Field.jsx';
import PatientPicker from './PatientPicker.jsx';

const ALL_SLOTS = daySlots(); // ["09:00", "09:15", ...]

// "14:30" -> "2:30 PM" in the user's own style (works for any day, only the clock part is shown)
function slotLabel(time) {
  return formatTime(localDateTime(todayLocal(), time).toISOString());
}

// onBooked(appointment) after the API saves it; onCancel closes the form.
// initialDay / initialDoctorId start the form on what the page is showing.
export default function BookAppointmentForm({ initialDay, initialDoctorId = '', onBooked, onCancel }) {
  const [patient, setPatient] = useState(null);
  const [doctorId, setDoctorId] = useState(initialDoctorId);
  // Booking is only for today or later, so a past day on the page starts the form on today
  const [day, setDay] = useState(initialDay >= todayLocal() ? initialDay : todayLocal());
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');

  const [doctors, setDoctors] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest('/doctors')
      // Only doctors with a profile can be booked (the API checks this too)
      .then((data) => setDoctors(data.doctors.filter((d) => d.doctorProfile)))
      .catch((err) => setFormError(`Could not load doctors: ${err.message}`));
  }, []);

  // For today, hide the times that have already passed. "Derived" from state, not stored in state.
  const now = new Date();
  const slots = day === todayLocal() ? ALL_SLOTS.filter((t) => localDateTime(day, t) > now) : ALL_SLOTS;

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    // Checks the browser must do: without a day AND a time there is no moment to send
    const errors = {};
    if (!patient) errors.patientId = 'Choose a patient';
    if (!doctorId) errors.doctorId = 'Choose a doctor';
    if (!day) errors.day = 'Choose a day';
    if (!time) errors.scheduledAt = 'Choose a time';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const data = await apiRequest('/appointments', {
        method: 'POST',
        body: {
          patientId: patient.id,
          doctorId: Number(doctorId),
          // Local day + time -> one exact moment, sent in UTC ("...Z")
          scheduledAt: localDateTime(day, time).toISOString(),
          reason,
        },
      });
      onBooked(data.appointment);
    } catch (err) {
      // 400 (validation) and 409 (slot taken) both come with per-field details
      if (err.details) setFieldErrors(err.details);
      else setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-xl bg-white p-6 shadow">
      <h3 className="text-lg font-semibold text-slate-800">Book appointment</h3>

      <Field label="Patient" id="book-patient" error={fieldErrors.patientId}>
        <PatientPicker id="book-patient" value={patient} onChange={setPatient} />
      </Field>

      <Field label="Doctor" id="book-doctor" error={fieldErrors.doctorId}>
        <select
          id="book-doctor"
          value={doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
          className={inputClass}
        >
          <option value="">Select…</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} — {d.doctorProfile.specialization} ({formatFee(d.doctorProfile.consultationFee)})
            </option>
          ))}
        </select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Day" id="book-day" error={fieldErrors.day}>
          <input
            id="book-day"
            type="date"
            min={todayLocal()}
            value={day}
            onChange={(e) => {
              setDay(e.target.value);
              setTime(''); // a time picked for another day may not exist on this one
            }}
            className={inputClass}
          />
        </Field>

        <Field label="Time" id="book-time" error={fieldErrors.scheduledAt}>
          <select
            id="book-time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            disabled={!day || slots.length === 0}
            className={inputClass}
          >
            <option value="">{slots.length === 0 ? 'No times left today' : 'Select…'}</option>
            {slots.map((t) => (
              <option key={t} value={t}>
                {slotLabel(t)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Reason (optional)" id="book-reason" error={fieldErrors.reason}>
        <textarea
          id="book-reason"
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Fever for 3 days"
          className={inputClass}
        />
      </Field>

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
          {saving ? 'Booking…' : 'Book appointment'}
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
