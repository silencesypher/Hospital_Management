import { Fragment, useState } from 'react';
import { Link } from 'react-router';
import { apiRequest } from '../../lib/api.js';
import { formatTime } from '../../lib/format.js';
import StatusBadge from './StatusBadge.jsx';
import VisitNotePanel from './VisitNotePanel.jsx';

// Must match COMPLETE_EARLY_MINUTES on the server (appointment.validator.js)
const COMPLETE_EARLY_MINUTES = 30;

const actionClass =
  'rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-60';

// One appointment in the day table, with the actions this user is allowed to take.
// onUpdated(appointment) gets the changed appointment from the API.
export default function AppointmentRow({ appointment: a, user, showDoctor, onUpdated }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showNotes, setShowNotes] = useState(false);

  const isScheduled = a.status === 'SCHEDULED';
  // Doctors only ever see their own appointments, so no extra "is it mine?" check is needed here
  const canComplete =
    isScheduled &&
    user.role === 'DOCTOR' &&
    Date.now() >= new Date(a.scheduledAt).getTime() - COMPLETE_EARLY_MINUTES * 60 * 1000;
  const canCancel = isScheduled && ['ADMIN', 'RECEPTIONIST'].includes(user.role);
  // Notes: completed visits only. The doctor writes them; admins may read them (same as the API).
  const canSeeNotes = a.status === 'COMPLETED' && ['DOCTOR', 'ADMIN'].includes(user.role);
  const canEditNotes = canSeeNotes && user.role === 'DOCTOR';

  async function changeStatus(status) {
    setSaving(true);
    setError('');
    try {
      const data = await apiRequest(`/appointments/${a.id}/status`, { method: 'PATCH', body: { status } });
      onUpdated(data.appointment);
      // A doctor who just finished a visit usually writes the notes next, so open them
      if (status === 'COMPLETED') setShowNotes(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    const who = `${a.patient.firstName} ${a.patient.lastName}`;
    // Cancelling can't be undone, so ask first
    if (window.confirm(`Cancel ${who}'s appointment at ${formatTime(a.scheduledAt)}? This cannot be undone.`)) {
      changeStatus('CANCELLED');
    }
  }

  // Fragment: this component gives the table TWO rows (the visit, and its notes when open).
  // A <div> around them is not allowed inside <tbody>, a Fragment adds nothing to the page.
  return (
    <Fragment>
      <tr className="hover:bg-slate-50">
        <td className="px-4 py-3 font-medium text-slate-800">{formatTime(a.scheduledAt)}</td>
        <td className="px-4 py-3">
          <Link to={`/patients/${a.patient.patientNo}`} className="text-teal-700 hover:underline">
            {a.patient.firstName} {a.patient.lastName}
          </Link>
          <span className="ml-2 font-mono text-xs text-slate-400">{a.patient.patientNo}</span>
        </td>
        {showDoctor && <td className="px-4 py-3">{a.doctor.name}</td>}
        {/* whitespace-normal lets a long reason wrap instead of making the table very wide */}
        <td className="min-w-48 whitespace-normal px-4 py-3 text-slate-600">{a.reason ?? '—'}</td>
        <td className="px-4 py-3">
          <StatusBadge status={a.status} />
        </td>
        <td className="px-4 py-3 text-right">
          <div className="flex justify-end gap-2">
            {canComplete && (
              <button
                type="button"
                disabled={saving}
                onClick={() => changeStatus('COMPLETED')}
                className={`${actionClass} border-green-300 text-green-700 hover:bg-green-50`}
              >
                Mark completed
              </button>
            )}
            {canSeeNotes && (
              <button
                type="button"
                onClick={() => setShowNotes(!showNotes)}
                aria-expanded={showNotes}
                className={`${actionClass} border-teal-300 text-teal-700 hover:bg-teal-50`}
              >
                {showNotes ? 'Hide notes' : 'Notes'}
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                disabled={saving}
                onClick={handleCancel}
                className={`${actionClass} border-red-200 text-red-700 hover:bg-red-50`}
              >
                Cancel
              </button>
            )}
          </div>
          {error && <p className="mt-1 whitespace-normal text-xs text-red-600">{error}</p>}
        </td>
      </tr>
      {showNotes && (
        <tr>
          {/* colSpan: one cell as wide as the whole table (6 columns, or 5 without the doctor) */}
          <td colSpan={showDoctor ? 6 : 5} className="p-0">
            {/* On a phone the table is wider than the screen and scrolls sideways. 100cqw = the visible
                width of the scrolling box (the @container in AppointmentsPage), and sticky left-0 keeps
                the panel in view while scrolling, so no part of the form is hidden off screen. */}
            <div className="sticky left-0 w-[100cqw] whitespace-normal px-4 pb-4">
              <VisitNotePanel appointmentId={a.id} canEdit={canEditNotes} onClose={() => setShowNotes(false)} />
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  );
}
