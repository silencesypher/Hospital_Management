// "RECEPTIONIST" -> "Receptionist", "LAB_STAFF" -> "Lab staff"
function formatRole(role) {
  const text = role.replace('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function Topbar({ user, onLogout }) {
  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
      {/* Title hidden on small screens, where the sidebar already shows "HMS" */}
      <h1 className="hidden text-lg font-semibold text-slate-800 sm:block">
        Hospital Management System
      </h1>
      <div className="ml-auto flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-medium text-slate-800">{user.name}</p>
          <p className="text-xs text-slate-500">{formatRole(user.role)}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="whitespace-nowrap rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Log out
        </button>
      </div>
    </header>
  );
}
