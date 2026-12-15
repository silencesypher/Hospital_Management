import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router';
import { apiRequest } from '../lib/api.js';
import AddUserForm from '../components/users/AddUserForm.jsx';
import UserRow from '../components/users/UserRow.jsx';

// Admin-only page: lists all staff accounts
export default function UsersPage() {
  // The logged-in admin, so we can lock their own row
  const { user: currentUser } = useOutletContext();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    apiRequest('/users')
      .then((data) => setUsers(data.users))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function handleCreated(newUser) {
    // Add the new user to the top of the list (the API also sorts newest first),
    // so the table updates without fetching everything again
    setUsers([newUser, ...users]);
    setShowForm(false);
    setSuccessMessage(`${newUser.name} was added.`);
  }

  function handleUpdated(updatedUser) {
    // Replace the changed user in the list; keep every other user as it was.
    // {...u, ...updatedUser} keeps fields the PATCH response doesn't include (like createdAt)
    setUsers(users.map((u) => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u)));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-800">Users</h2>
          <p className="text-sm text-slate-500">Staff accounts that can log in to the system.</p>
        </div>
        {!showForm && (
          <button
            type="button"
            onClick={() => {
              setShowForm(true);
              setSuccessMessage('');
            }}
            className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            + Add user
          </button>
        )}
      </div>

      {showForm && <AddUserForm onCreated={handleCreated} onCancel={() => setShowForm(false)} />}

      {successMessage && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
          {successMessage}
        </p>
      )}

      {loading && <p className="text-slate-500">Loading users…</p>}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {!loading && !error && (
        // overflow-x-auto lets the table scroll sideways on small screens
        <div className="overflow-x-auto rounded-xl bg-white shadow">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <UserRow
                  key={u.id}
                  user={u}
                  isSelf={u.id === currentUser.id}
                  onUpdated={handleUpdated}
                />
              ))}
            </tbody>
          </table>
          {users.length === 0 && <p className="p-4 text-slate-500">No users yet.</p>}
        </div>
      )}
    </div>
  );
}
