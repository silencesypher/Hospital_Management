import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router';
import { apiRequest } from '../lib/api.js';
import { formatFee } from '../lib/format.js';
import { canManageDoctors } from '../lib/permissions.js';
import DoctorProfileForm from '../components/doctors/DoctorProfileForm.jsx';

// Every logged-in role can see the doctors; admins can set up their profiles
export default function DoctorsPage() {
  const { user } = useOutletContext();
  const canManage = canManageDoctors(user);

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // The id of the doctor whose form is open (only one at a time), or null
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    apiRequest('/doctors')
      .then((data) => setDoctors(data.doctors))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function handleSaved(updatedDoctor) {
    setDoctors(doctors.map((d) => (d.id === updatedDoctor.id ? updatedDoctor : d)));
    setEditingId(null);
  }

  // Doctors without a profile are only worth pointing out to the people who can fix it
  const missingProfiles = doctors.filter((d) => !d.doctorProfile).length;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">Doctors</h2>
        <p className="text-sm text-slate-500">
          Active doctors. New doctors are added as users with the Doctor role.
        </p>
      </div>

      {canManage && missingProfiles > 0 && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {missingProfiles === 1 ? '1 doctor needs' : `${missingProfiles} doctors need`} a profile
          before patients can book with them.
        </p>
      )}

      {loading && <p className="text-slate-500">Loading doctors…</p>}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {!loading && !error && doctors.length === 0 && (
        <p className="rounded-xl bg-white p-4 text-slate-500 shadow">No active doctors yet.</p>
      )}

      {/* A responsive grid: 1 column on phones, 2 on tablets, 3 on wide screens */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {doctors.map((doctor) => {
          const profile = doctor.doctorProfile;
          const isEditing = editingId === doctor.id;

          return (
            <div key={doctor.id} className="flex flex-col rounded-xl bg-white p-5 shadow">
              <div className="mb-3">
                <h3 className="font-semibold text-slate-800">{doctor.name}</h3>
                <p className="text-sm text-slate-500">{doctor.email}</p>
              </div>

              {isEditing ? (
                <DoctorProfileForm
                  doctor={doctor}
                  onSaved={handleSaved}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  {profile ? (
                    <dl className="space-y-1 text-sm">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Specialization</dt>
                        <dd className="text-right font-medium text-slate-800">{profile.specialization}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Qualification</dt>
                        <dd className="text-right font-medium text-slate-800">{profile.qualification}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Consultation fee</dt>
                        <dd className="text-right font-medium text-slate-800">
                          {formatFee(profile.consultationFee)}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="text-sm text-slate-400">Profile not set up yet.</p>
                  )}

                  {canManage && (
                    // mt-auto pushes the button to the bottom, so buttons line up across cards
                    <div className="mt-auto pt-4">
                      <button
                        type="button"
                        onClick={() => setEditingId(doctor.id)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {profile ? 'Edit profile' : 'Set up profile'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
