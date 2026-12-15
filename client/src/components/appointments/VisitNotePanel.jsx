import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { formatDate, formatTime } from '../../lib/format.js';
import Field, { inputClass } from '../ui/Field.jsx';

const EMPTY_NOTE = { symptoms: '', diagnosis: '', advice: '' };

// One read-only part of a note, for people who may read but not write (admins)
function NoteText({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      {/* whitespace-pre-line keeps the line breaks the doctor typed */}
      <dd className="mt-1 whitespace-pre-line text-slate-800">{children || '—'}</dd>
    </div>
  );
}

// The notes of one completed visit.
// canEdit: the visit's own doctor gets a form; everyone else allowed in (admins) gets read-only text.
export default function VisitNotePanel({ appointmentId, canEdit, onClose }) {
  const [note, setNote] = useState(null); // what is saved on the server (null = nothing yet)
  const [form, setForm] = useState(EMPTY_NOTE); // what is in the boxes right now
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');

  useEffect(() => {
    let ignore = false;
    apiRequest(`/appointments/${appointmentId}/note`)
      .then((data) => {
        if (ignore) return;
        setNote(data.note);
        // Fill the boxes with the saved note; ?? '' because advice can be null
        if (data.note) {
          setForm({ symptoms: data.note.symptoms, diagnosis: data.note.diagnosis, advice: data.note.advice ?? '' });
        }
      })
      .catch((err) => {
        if (!ignore) setLoadError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [appointmentId]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setSavedMessage('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSavedMessage('');

    // The same required fields the server checks, so the doctor gets instant feedback
    const missing = {};
    if (!form.symptoms.trim()) missing.symptoms = 'Symptoms are required';
    if (!form.diagnosis.trim()) missing.diagnosis = 'Diagnosis is required';
    if (Object.keys(missing).length > 0) {
      setErrors(missing);
      return;
    }

    setSaving(true);
    try {
      const data = await apiRequest(`/appointments/${appointmentId}/note`, { method: 'PUT', body: form });
      setNote(data.note);
      setSavedMessage('Notes saved.');
    } catch (err) {
      // 400: field messages from the validator; anything else (e.g. 409) goes on top
      setErrors(err.details ?? { form: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 rounded-lg border border-teal-100 bg-teal-50/40 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h4 className="font-semibold text-slate-800">Visit notes</h4>
          {note && (
            <p className="text-xs text-slate-500">
              Last saved {formatDate(note.updatedAt)} at {formatTime(note.updatedAt)}
            </p>
          )}
        </div>
        <button type="button" onClick={onClose} className="text-sm font-medium text-slate-500 hover:text-slate-800">
          Close
        </button>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading notes…</p>}

      {loadError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
      )}

      {/* Read-only (admins) */}
      {!loading && !loadError && !canEdit &&
        (note ? (
          <dl className="space-y-3">
            <NoteText label="Symptoms">{note.symptoms}</NoteText>
            <NoteText label="Diagnosis">{note.diagnosis}</NoteText>
            <NoteText label="Advice">{note.advice}</NoteText>
          </dl>
        ) : (
          <p className="text-sm text-slate-500">The doctor has not written notes for this visit yet.</p>
        ))}

      {/* Form (the visit's own doctor) */}
      {!loading && !loadError && canEdit && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {errors.form && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {errors.form}
            </p>
          )}

          <Field label="Symptoms" id={`note-symptoms-${appointmentId}`} error={errors.symptoms}>
            <textarea
              id={`note-symptoms-${appointmentId}`}
              name="symptoms"
              rows={3}
              value={form.symptoms}
              onChange={handleChange}
              placeholder="What the patient reported"
              className={inputClass}
            />
          </Field>

          <Field label="Diagnosis" id={`note-diagnosis-${appointmentId}`} error={errors.diagnosis}>
            <input
              id={`note-diagnosis-${appointmentId}`}
              name="diagnosis"
              value={form.diagnosis}
              onChange={handleChange}
              className={inputClass}
            />
          </Field>

          <Field label="Advice (optional)" id={`note-advice-${appointmentId}`} error={errors.advice}>
            <textarea
              id={`note-advice-${appointmentId}`}
              name="advice"
              rows={3}
              value={form.advice}
              onChange={handleChange}
              placeholder="Tests, lifestyle, when to come back…"
              className={inputClass}
            />
          </Field>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {saving ? 'Saving…' : note ? 'Save changes' : 'Save notes'}
            </button>
            {savedMessage && (
              <p role="status" className="text-sm text-green-700">
                {savedMessage}
              </p>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
