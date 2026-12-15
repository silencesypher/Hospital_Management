import { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { apiRequest } from '../lib/api.js';
import { addDays, dayOf, dayRange, isValidDay, todayLocal } from '../lib/dates.js';
import { formatDate, formatDayLong, formatEnum, formatTime } from '../lib/format.js';
import { canBookAppointments } from '../lib/permissions.js';
import BookAppointmentForm from '../components/appointments/BookAppointmentForm.jsx';

const statusStyles = {
  SCHEDULED: 'bg-blue-50 text-blue-700',
  COMPLETED: 'bg-green-50 text-green-700',
  CANCELLED: 'bg-slate-100 text-slate-500 line-through',
};

const navButtonClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50';

// One day of appointments. Admins and receptionists see everyone's; doctors see their own.
export default function AppointmentsPage() {
  const { user } = useOutletContext();
  const isDoctor = user.role === 'DOCTOR';
  const canBook = canBookAppointments(user);

  // The chosen day and doctor live in the URL (?date=2026-12-20&doctor=5), so a reload,
  // a bookmark or a shared link opens the same view
  const [searchParams, setSearchParams] = useSearchParams();
  const day = isValidDay(searchParams.get('date')) ? searchParams.get('date') : todayLocal();
  const doctorFilter = searchParams.get('doctor') ?? '';

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  // Changing this number makes the list load again (used after booking)
  const [reloadKey, setReloadKey] = useState(0);

  // Changes some URL values and keeps the rest; an empty value removes it from the URL
  function updateParams(changes) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    // replace: true -> moving between days doesn't fill the Back button history
    setSearchParams(next, { replace: true });
  }

  // The doctor dropdown (not needed when a doctor is logged in: they only see their own)
  useEffect(() => {
    if (isDoctor) return;
    apiRequest('/doctors')
      .then((data) => setDoctors(data.doctors))
      .catch(() => setDoctors([])); // the list still works without the filter
  }, [isDoctor]);

  // Load the day's appointments whenever the day or the doctor filter changes
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');

    const { from, to } = dayRange(day); // start and end of the day in the user's time zone
    const params = new URLSearchParams({ from, to });
    if (doctorFilter) params.set('doctorId', doctorFilter);

    // URLSearchParams also encodes the values safely for the URL
    apiRequest(`/appointments?${params}`)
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
  }, [day, doctorFilter, reloadKey]);

  function handleBooked(appointment) {
    setShowForm(false);
    setSuccessMessage(
      `Booked ${appointment.patient.firstName} ${appointment.patient.lastName} with ${appointment.doctor.name} ` +
        `on ${formatDate(appointment.scheduledAt)} at ${formatTime(appointment.scheduledAt)}.`,
    );
    // Jump to the booked day, so the new appointment is on screen.
    // Keep the doctor filter only if it is the same doctor, otherwise it would hide the booking.
    const sameDoctor = doctorFilter === String(appointment.doctor.id);
    updateParams({ date: dayOf(appointment.scheduledAt), doctor: sameDoctor ? doctorFilter : '' });
    setReloadKey((key) => key + 1); // reload even if we were already on that day
  }

  const isToday = day === todayLocal();
  const activeCount = appointments.filter((a) => a.status !== 'CANCELLED').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Appointments</h2>
          <p className="text-sm text-slate-500">
            {isDoctor ? 'Your appointments for the day.' : 'All appointments for the day.'}
          </p>
        </div>
        {canBook && !showForm && (
          <button
            type="button"
            onClick={() => {
              setShowForm(true);
              setSuccessMessage('');
            }}
            className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            + Book appointment
          </button>
        )}
      </div>

      {showForm && (
        <BookAppointmentForm
          initialDay={day}
          initialDoctorId={doctorFilter}
          onBooked={handleBooked}
          onCancel={() => setShowForm(false)}
        />
      )}

      {successMessage && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          {successMessage}
        </p>
      )}

      {/* Day navigation and filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateParams({ date: addDays(day, -1) })}
          className={navButtonClass}
          aria-label="Previous day"
        >
          ‹
        </button>
        <label htmlFor="appointment-day" className="sr-only">
          Day
        </label>
        <input
          id="appointment-day"
          type="date"
          value={day}
          // Clearing the date box gives "", which falls back to today
          onChange={(e) => updateParams({ date: e.target.value })}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => updateParams({ date: addDays(day, 1) })}
          className={navButtonClass}
          aria-label="Next day"
        >
          ›
        </button>
        {!isToday && (
          <button type="button" onClick={() => updateParams({ date: '' })} className={navButtonClass}>
            Today
          </button>
        )}

        {!isDoctor && (
          <>
            <label htmlFor="doctor-filter" className="sr-only">
              Doctor
            </label>
            <select
              id="doctor-filter"
              value={doctorFilter}
              onChange={(e) => updateParams({ doctor: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:ml-auto"
            >
              <option value="">All doctors</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      <p className="font-medium text-slate-700">
        {formatDayLong(day)}
        {isToday && <span className="ml-2 text-sm font-normal text-teal-700">(today)</span>}
        {!loading && !error && (
          <span className="ml-2 text-sm font-normal text-slate-500">
            · {activeCount} {activeCount === 1 ? 'appointment' : 'appointments'}
          </span>
        )}
      </p>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {!error && (
        <div className={`overflow-x-auto rounded-xl bg-white shadow ${loading ? 'opacity-60' : ''}`}>
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Patient</th>
                {!isDoctor && <th className="px-4 py-3 font-medium">Doctor</th>}
                <th className="px-4 py-3 font-medium">Reason</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{formatTime(a.scheduledAt)}</td>
                  <td className="px-4 py-3">
                    <Link to={`/patients/${a.patient.patientNo}`} className="text-teal-700 hover:underline">
                      {a.patient.firstName} {a.patient.lastName}
                    </Link>
                    <span className="ml-2 font-mono text-xs text-slate-400">{a.patient.patientNo}</span>
                  </td>
                  {!isDoctor && <td className="px-4 py-3">{a.doctor.name}</td>}
                  {/* whitespace-normal lets a long reason wrap instead of making the table very wide */}
                  <td className="min-w-48 whitespace-normal px-4 py-3 text-slate-600">{a.reason ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[a.status]}`}>
                      {formatEnum(a.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && appointments.length === 0 && (
            <p className="p-4 text-slate-500">No appointments on this day.</p>
          )}
        </div>
      )}
    </div>
  );
}
