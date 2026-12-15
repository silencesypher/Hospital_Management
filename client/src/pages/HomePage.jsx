import { useOutletContext } from 'react-router';

// The dashboard, shown at "/" inside the app layout
export default function HomePage() {
  // Reads the "context" that AppLayout passed to <Outlet>
  const { user } = useOutletContext();

  return (
    <div className="rounded-xl bg-white p-6 shadow">
      <h2 className="text-xl font-semibold text-slate-800">Welcome, {user.name}!</h2>
      <p className="mt-1 text-slate-500">
        Use the menu to move between sections of the hospital system.
      </p>
    </div>
  );
}
