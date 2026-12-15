import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { apiRequest } from '../../lib/api.js';
import { dayOf } from '../../lib/dates.js';
import { formatDate, formatTime } from '../../lib/format.js';
import StatusBadge from '../appointments/StatusBadge.jsx';
import NoteText from '../appointments/NoteText.jsx';
import PrescriptionTable from '../appointments/PrescriptionTable.jsx';

// One visit in the history. Its own component so each visit remembers whether its note is open.
function AppointmentItem({ appointment: a }) {
  const [showNote, setShowNote] = useState(false);
  const note = a.visitNote;

  return (
    <li className="px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {/* The date opens that day on the Appointments page */}
        <Link
          to={`/appointments?date=${dayOf(a.scheduledAt)}`}
          className="w-40 font-medium text-teal-700 hover:underline"
        >
          {formatDate(a.scheduledAt)}, {formatTime(a.scheduledAt)}
        </Link>
        <span className="w-36 text-slate-700">{a.doctor.name}</span>
        {/* min-w-32: on narrow screens the reason drops to its own line instead of being squeezed under the badge */}
        <span className="min-w-32 flex-1 text-slate-500">{a.reason ?? '—'}</span>
        <StatusBadge status={a.status} />
      </div>

      {/* The API only sends "visitNote" to people allowed to read notes:
          undefined = not allowed (show nothing), null = allowed but nothing written yet */}
      {note && (
        <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-slate-700">
              <span className="text-slate-500">Diagnosis:</span> <span className="font-medium">{note.diagnosis}</span>
              {note.prescriptionItems.length > 0 && (
                <span className="text-slate-500">
                  {' · '}
                  {note.prescriptionItems.length} {note.prescriptionItems.length === 1 ? 'medicine' : 'medicines'}
                </span>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowNote(!showNote)}
              aria-expanded={showNote}
              className="text-xs font-medium text-teal-700 hover:underline"
            >
              {showNote ? 'Hide note' : 'Show full note'}
            </button>
          </div>
          {showNote && (
            <dl className="mt-3 space-y-3 border-t border-slate-200 pt-3">
              <NoteText label="Symptoms">{note.symptoms}</NoteText>
              <NoteText label="Advice">{note.advice}</NoteText>
              <div>
                <dt className="mb-1 text-sm text-slate-500">Prescription</dt>
                <dd>
                  <PrescriptionTable items={note.prescriptionItems} />
                </dd>
              </div>
            </dl>
          )}
        </div>
      )}
      {note === null && a.status === 'COMPLETED' && (
        <p className="mt-2 text-xs text-slate-400">No notes written for this visit.</p>
      )}
    </li>
  );
}

// One list (Upcoming or Past) of appointments
function AppointmentList({ title, appointments, emptyText }) {
  return (
    <div>
      <h4 className="mb-2 text-sm font-semibold text-slate-600">
        {title} <span className="font-normal text-slate-400">({appointments.length})</span>
      </h4>
      {appointments.length === 0 ? (
        <p className="text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {appointments.map((a) => (
            <AppointmentItem key={a.id} appointment={a} />
          ))}
        </ul>
      )}
    </div>
  );
}

// The "Appointments" card on a patient's page: upcoming visits first, then the history
export default function PatientAppointments({ patientNo }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');

    apiRequest(`/patients/${encodeURIComponent(patientNo)}/appointments`)
      .then((data) => {
        if (!ignore) setAppointments(data.appointments);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [patientNo]);

  // The API sends newest first. Upcoming = still scheduled and not yet started;
  // reversed so the next visit is at the top. Everything else is history.
  const now = Date.now();
  const isUpcoming = (a) => a.status === 'SCHEDULED' && new Date(a.scheduledAt).getTime() >= now;
  const upcoming = appointments.filter(isUpcoming).reverse();
  const past = appointments.filter((a) => !isUpcoming(a));

  return (
    <div className="rounded-xl bg-white p-6 shadow">
      <h3 className="mb-4 text-lg font-semibold text-slate-800">Appointments</h3>

      {loading && <p className="text-sm text-slate-500">Loading appointments…</p>}

      {!loading && error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {!loading && !error && (
        <div className="space-y-6">
          <AppointmentList title="Upcoming" appointments={upcoming} emptyText="No upcoming appointments." />
          <AppointmentList title="Past" appointments={past} emptyText="No past appointments." />
        </div>
      )}
    </div>
  );
}
