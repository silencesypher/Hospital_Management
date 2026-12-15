import { useState } from 'react';
import { apiRequest } from '../../lib/api.js';
import { ROLES, formatDate, formatRole } from '../../lib/format.js';

// One row of the users table, with its own "saving" and "error" state.
// isSelf: true for the logged-in admin's own row (they can't demote or disable themselves).
// onUpdated(user) tells the page about the saved changes.
export default function UserRow({ user, isSelf, onUpdated }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Sends only the changed fields, e.g. { role: 'DOCTOR' } or { isActive: false }
  async function update(changes) {
    setSaving(true);
    setError('');
    try {
      const data = await apiRequest(`/users/${user.id}`, { method: 'PATCH', body: changes });
      onUpdated(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleToggleActive() {
    if (user.isActive) {
      // window.confirm shows the browser's OK/Cancel box and returns true or false
      const ok = window.confirm(`Disable ${user.name}? They will not be able to log in.`);
      if (!ok) return;
    }
    update({ isActive: !user.isActive });
  }

  return (
    <tr className={`hover:bg-slate-50 ${saving ? 'opacity-60' : ''}`}>
      <td className="px-4 py-3 font-medium text-slate-800">
        {user.name}
        {isSelf && <span className="ml-2 text-xs font-normal text-slate-400">(you)</span>}
        {error && <p className="mt-1 text-xs font-normal text-red-600">{error}</p>}
      </td>
      <td className="px-4 py-3 text-slate-600">{user.email}</td>
      <td className="px-4 py-3">
        <select
          aria-label={`Role of ${user.name}`}
          value={user.role}
          disabled={isSelf || saving}
          onChange={(e) => update({ role: e.target.value })}
          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm disabled:cursor-not-allowed disabled:bg-slate-100"
        >
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {formatRole(role)}
            </option>
          ))}
        </select>
      </td>
      <td className="px-4 py-3">
        {user.isActive ? (
          <span className="text-green-700">Active</span>
        ) : (
          <span className="text-red-600">Disabled</span>
        )}
      </td>
      <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDate(user.createdAt)}</td>
      <td className="px-4 py-3 text-right">
        {!isSelf && (
          <button
            type="button"
            disabled={saving}
            onClick={handleToggleActive}
            className={`whitespace-nowrap rounded-lg border px-3 py-1 text-sm font-medium ${
              user.isActive
                ? 'border-red-200 text-red-700 hover:bg-red-50'
                : 'border-green-200 text-green-700 hover:bg-green-50'
            }`}
          >
            {user.isActive ? 'Disable' : 'Enable'}
          </button>
        )}
      </td>
    </tr>
  );
}
