import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { apiRequest } from '../../lib/api.js';
import { dayOf } from '../../lib/dates.js';
import { formatDate, formatTime } from '../../lib/format.js';
import StatusBadge from '../appointments/StatusBadge.jsx';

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
            <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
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
            </li>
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
