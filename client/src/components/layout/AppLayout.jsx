import { Outlet } from 'react-router';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

// The frame around every page after login: sidebar + top bar + page area
export default function AppLayout({ user, onLogout }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-100 md:flex-row">
      <Sidebar user={user} />
      <div className="flex flex-1 flex-col">
        <Topbar user={user} onLogout={onLogout} />
        <main className="flex-1 p-6">
          {/* Outlet = "put the matching child route's page here".
              context lets those pages read the user with useOutletContext() */}
          <Outlet context={{ user }} />
        </main>
      </div>
    </div>
  );
}
