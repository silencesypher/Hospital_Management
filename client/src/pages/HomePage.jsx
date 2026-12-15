// Shown after login. Receives the user and a logout function from App.
export default function HomePage({ user, onLogout }) {
  return (
    <div className="rounded-xl bg-white p-6 shadow">
      <p className="text-slate-700">
        Welcome, <strong>{user.name}</strong>!
      </p>
      <p className="mt-1 text-sm text-slate-500">
        {user.email} · {user.role}
      </p>
      <button
        type="button"
        onClick={onLogout}
        className="mt-6 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        Log out
      </button>
    </div>
  );
}
