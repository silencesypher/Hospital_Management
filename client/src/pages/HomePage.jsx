import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { apiRequest } from '../lib/api.js';
import { dayOf, dayRange, todayLocal } from '../lib/dates.js';
import { formatDate, formatDayLong, formatTime } from '../lib/format.js';
import StatCard from '../components/dashboard/StatCard.jsx';

// "Good morning" / "Good afternoon" / "Good evening" from the user's own clock
function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

// { SCHEDULED: 2, COMPLETED: 1, CANCELLED: 1 } -> "1 completed · 2 scheduled · 1 cancelled"
function statusDetail(counts) {
  return `${counts.COMPLETED} completed · ${counts.SCHEDULED} scheduled · ${counts.CANCELLED} cancelled`;
}

// Admins and the front desk: the whole hospital's day
function StaffDashboard({ stats }) {
  const { appointmentsToday: today } = stats;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Appointments today"
        // Cancelled ones are not visits, so they are not in the big number (same as the Appointments page)
        value={today.SCHEDULED + today.COMPLETED}
        detail={statusDetail(today)}
        to="/appointments"
      />
      <StatCard label="New patients today" value={stats.patientsToday} to="/patients" />
      <StatCard label="Total patients" value={stats.totalPatients} to="/patients" />
      <StatCard label="Active doctors" value={stats.activeDoctors} to="/doctors" />
    </div>
  );
}

// A doctor: their own day and who is next
function DoctorDashboard({ stats }) {
  const { appointmentsToday: today, nextAppointment: next } = stats;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <StatCard
        label="My appointments today"
        value={today.SCHEDULED + today.COMPLETED}
        detail={statusDetail(today)}
        to="/appointments"
      />

      <div className="rounded-xl bg-white p-5 shadow">
        <p className="text-sm text-slate-500">Next patient</p>
        {next ? (
          <>
            <Link
              to={`/patients/${next.patient.patientNo}`}
              className="mt-1 block text-2xl font-semibold text-teal-700 hover:underline"
            >
              {next.patient.firstName} {next.patient.lastName}
            </Link>
            <Link
              to={`/appointments?date=${dayOf(next.scheduledAt)}`}
              className="mt-1 block text-sm text-slate-500 hover:underline"
            >
              {/* Just the time if it is today, otherwise the date too */}
              {dayOf(next.scheduledAt) === todayLocal()
                ? `Today at ${formatTime(next.scheduledAt)}`
                : `${formatDate(next.scheduledAt)} at ${formatTime(next.scheduledAt)}`}
              {next.reason && ` · ${next.reason}`}
            </Link>
          </>
        ) : (
          <p className="mt-1 text-slate-500">No upcoming appointments.</p>
        )}
      </div>
    </div>
  );
}

// Lab staff: there is no lab module yet
function LabDashboard({ stats }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="Total patients" value={stats.totalPatients} to="/patients" />
    </div>
  );
}

// The dashboard, shown at "/" inside the app layout
export default function HomePage() {
  const { user } = useOutletContext();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    // "Today" in the user's time zone, sent as a UTC range (see lib/dates.js)
    const { from, to } = dayRange(todayLocal());
    const query = new URLSearchParams({ from, to });

    apiRequest(`/dashboard?${query}`)
      .then((data) => {
        if (!ignore) setStats(data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">
          {greeting()}, {user.name}
        </h2>
        <p className="text-sm text-slate-500">{formatDayLong(todayLocal())}</p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {!stats && !error && <p className="text-slate-500">Loading…</p>}

      {stats && user.role === 'DOCTOR' && <DoctorDashboard stats={stats} />}
      {stats && ['ADMIN', 'RECEPTIONIST'].includes(user.role) && <StaffDashboard stats={stats} />}
      {stats && user.role === 'LAB_STAFF' && <LabDashboard stats={stats} />}
    </div>
  );
}
