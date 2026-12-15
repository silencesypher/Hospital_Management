import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { apiRequest } from '../lib/api.js';
import { formatAge, formatEnum } from '../lib/format.js';
import PatientForm from '../components/patients/PatientForm.jsx';
import { canManagePatients } from '../lib/permissions.js';

// Every logged-in role can look up patients here
export default function PatientsPage() {
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { user } = useOutletContext();
  const canRegister = canManagePatients(user);
  const [showForm, setShowForm] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Runs on first load and again every time "search" changes
  useEffect(() => {
    // Set to true by the cleanup below, once this search is out of date
    let ignore = false;

    // "Debounce": wait until the user stops typing for 300 ms before calling the API,
    // instead of sending one request per key press
    const timer = setTimeout(() => {
      setLoading(true);
      setError('');
      // encodeURIComponent makes text safe inside a URL ("a b" -> "a%20b")
      apiRequest(`/patients?search=${encodeURIComponent(search.trim())}`)
        .then((data) => {
          if (!ignore) setPatients(data.patients);
        })
        .catch((err) => {
          if (!ignore) setError(err.message);
        })
        .finally(() => {
          if (!ignore) setLoading(false);
        });
    }, 300);

    // Cleanup runs before the next effect (the user typed again) or when leaving the page.
    // It cancels the waiting timer, and "ignore" makes an older, slower answer
    // throw itself away so it can't overwrite newer results.
    return () => {
      clearTimeout(timer);
      ignore = true;
    };
  }, [search]);

  // Called by PatientForm with the typed values; errors thrown here are shown in the form
  async function registerPatient(form) {
    const { patient } = await apiRequest('/patients', { method: 'POST', body: form });
    handleRegistered(patient);
  }

  function handleRegistered(patient) {
    // Show the new patient at the top straight away.
    // Clearing the search also makes sure they are not hidden by an old filter.
    setPatients([patient, ...patients]);
    setSearch('');
    setShowForm(false);
    setSuccessMessage(`${patient.firstName} ${patient.lastName} was registered as ${patient.patientNo}.`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Patients</h2>
          <p className="text-sm text-slate-500">People registered at the hospital.</p>
        </div>
        {/* Hidden for doctors, lab staff and pharmacists */}
        {canRegister && !showForm && (
          <button
            type="button"
            onClick={() => {
              setShowForm(true);
              setSuccessMessage('');
            }}
            className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            + Register patient
          </button>
        )}
      </div>

      {showForm && (
        <PatientForm
          title="Register patient"
          submitLabel="Register patient"
          onSubmit={registerPatient}
          onCancel={() => setShowForm(false)}
        />
      )}

      {successMessage && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          {successMessage}
        </p>
      )}

      <div>
        <label htmlFor="patient-search" className="sr-only">
          Search patients
        </label>
        <input
          id="patient-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, phone or patient number…"
          className="w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {!error && (
        // The table stays on screen while a new search loads; it just fades a little
        <div className={`overflow-x-auto rounded-xl bg-white shadow ${loading ? 'opacity-60' : ''}`}>
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Patient no.</th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Age</th>
                <th className="px-4 py-3 font-medium">Gender</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Blood group</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {patients.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-slate-600">{p.patientNo}</td>
                  <td className="px-4 py-3 font-medium">
                    {/* A real link: works with keyboard, middle-click and "open in new tab" */}
                    <Link to={`/patients/${p.patientNo}`} className="text-teal-700 hover:underline">
                      {p.firstName} {p.lastName}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{formatAge(p.dateOfBirth)}</td>
                  <td className="px-4 py-3">{formatEnum(p.gender)}</td>
                  <td className="px-4 py-3">{p.phone}</td>
                  {/* ?? shows a dash when the value is null (unknown) */}
                  <td className="px-4 py-3">{p.bloodGroup ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && patients.length === 0 && (
            <p className="p-4 text-slate-500">
              {search.trim() ? `No patients match "${search.trim()}".` : 'No patients registered yet.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
