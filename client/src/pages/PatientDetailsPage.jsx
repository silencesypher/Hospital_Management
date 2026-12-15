import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router';
import { apiRequest } from '../lib/api.js';
import { formatAge, formatDate, formatDateOnly, formatEnum } from '../lib/format.js';
import { canManagePatients, canViewAppointments } from '../lib/permissions.js';
import PatientForm, { patientToForm } from '../components/patients/PatientForm.jsx';
import PatientAppointments from '../components/patients/PatientAppointments.jsx';

// One label + value pair in the details card
function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      {/* ?? '—' shows a dash for optional fields that were left empty (null) */}
      <dd className="mt-1 font-medium text-slate-800">{children ?? '—'}</dd>
    </div>
  );
}

// Shown at /patients/:patientNo, e.g. /patients/P-00001
export default function PatientDetailsPage() {
  // useParams reads the ":patientNo" part of the URL
  const { patientNo } = useParams();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { user } = useOutletContext();
  const canEdit = canManagePatients(user);
  const [editing, setEditing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Runs again if the URL changes to another patient while this page is open
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');
    setEditing(false);
    setSuccessMessage('');

    apiRequest(`/patients/${encodeURIComponent(patientNo)}`)
      .then((data) => {
        if (!ignore) setPatient(data.patient);
      })
      .catch((err) => {
        if (!ignore) setError(err.message); // e.g. "Patient not found" (404)
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [patientNo]);

  // Called by PatientForm; if the API rejects the change, the form shows the errors
  async function saveChanges(form) {
    const data = await apiRequest(`/patients/${encodeURIComponent(patient.patientNo)}`, {
      method: 'PATCH',
      body: form,
    });
    setPatient(data.patient); // show the saved values (already cleaned up by the server)
    setEditing(false);
    setSuccessMessage('Changes saved.');
  }

  return (
    <div className="space-y-4">
      <Link to="/patients" className="text-sm font-medium text-teal-700 hover:underline">
        ← Back to patients
      </Link>

      {loading && <p className="text-slate-500">Loading patient…</p>}

      {!loading && error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {successMessage && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          {successMessage}
        </p>
      )}

      {!loading && patient && editing && (
        <PatientForm
          title={`Edit ${patient.patientNo}`}
          submitLabel="Save changes"
          // The form starts filled in with the current details
          initialValues={patientToForm(patient)}
          onSubmit={saveChanges}
          onCancel={() => setEditing(false)}
        />
      )}

      {!loading && patient && !editing && (
        <div className="rounded-xl bg-white p-6 shadow">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="font-mono text-sm text-slate-500">{patient.patientNo}</p>
              <h2 className="text-2xl font-semibold text-slate-800">
                {patient.firstName} {patient.lastName}
              </h2>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setSuccessMessage('');
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </button>
            )}
          </div>

          {/* <dl> = "description list": the right HTML for label/value pairs */}
          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Gender">{formatEnum(patient.gender)}</Detail>
            <Detail label="Date of birth">
              {formatDateOnly(patient.dateOfBirth)} ({formatAge(patient.dateOfBirth)})
            </Detail>
            <Detail label="Blood group">{patient.bloodGroup}</Detail>
            <Detail label="Phone">{patient.phone}</Detail>
            <Detail label="Email">{patient.email}</Detail>
            <Detail label="Registered on">{formatDate(patient.createdAt)}</Detail>
            <div className="sm:col-span-2 lg:col-span-3">
              <Detail label="Address">{patient.address}</Detail>
            </div>
          </dl>
        </div>
      )}

      {/* Lab staff cannot see appointments, so the card is not shown to them at all */}
      {!loading && patient && canViewAppointments(user) && (
        <PatientAppointments patientNo={patient.patientNo} />
      )}
    </div>
  );
}
