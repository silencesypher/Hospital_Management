import { useState } from 'react';
import { Link } from 'react-router';
import { apiRequest } from '../../lib/api.js';
import { formatEnum, formatTime } from '../../lib/format.js';

const statusStyles = {
  SCHEDULED: 'bg-blue-50 text-blue-700',
  COMPLETED: 'bg-green-50 text-green-700',
  CANCELLED: 'bg-slate-100 text-slate-500 line-through',
};

// Must match COMPLETE_EARLY_MINUTES on the server (appointment.validator.js)
const COMPLETE_EARLY_MINUTES = 30;

const actionClass =
  'rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-60';

// One appointment in the day table, with the actions this user is allowed to take.
// onUpdated(appointment) gets the changed appointment from the API.
export default function AppointmentRow({ appointment: a, user, showDoctor, onUpdated }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isScheduled = a.status === 'SCHEDULED';
  // Doctors only ever see their own appointments, so no extra "is it mine?" check is needed here
  const canComplete =
    isScheduled &&
    user.role === 'DOCTOR' &&
    Date.now() >= new Date(a.scheduledAt).getTime() - COMPLETE_EARLY_MINUTES * 60 * 1000;
  const canCancel = isScheduled && ['ADMIN', 'RECEPTIONIST'].includes(user.role);

  async function changeStatus(status) {
    setSaving(true);
    setError('');
    try {
      const data = await apiRequest(`/appointments/${a.id}/status`, { method: 'PATCH', body: { status } });
      onUpdated(data.appointment);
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

  return (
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
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[a.status]}`}>
          {formatEnum(a.status)}
        </span>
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
  );
}
