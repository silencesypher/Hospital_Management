import { NavLink } from 'react-router';

// All menu items in one list. "roles" says who may see an item; leave it out for everyone.
// New pages are added here as we build them.
const navItems = [
  { label: 'Dashboard', to: '/' },
  { label: 'Patients', to: '/patients' },
  { label: 'Appointments', to: '/appointments', roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR'] },
  { label: 'Doctors', to: '/doctors' },
  { label: 'Users', to: '/users', roles: ['ADMIN'] },
];

export default function Sidebar({ user }) {
  const visibleItems = navItems.filter((item) => !item.roles || item.roles.includes(user.role));

  return (
    <aside className="bg-slate-900 text-slate-200 md:min-h-screen md:w-60">
      <div className="px-5 py-5 text-lg font-bold text-white">🏥 HMS</div>
      <nav className="flex gap-1 px-3 pb-3 md:flex-col">
        {visibleItems.map((item) => (
          // "key" helps React keep track of each item in a list
          <NavLink
            key={item.to}
            to={item.to}
            // Dashboard ("/") must match exactly, or it would be active on every page.
            // Other links stay active on their sub-pages: /patients/P-00001 keeps "Patients" lit.
            end={item.to === '/'}
            // NavLink tells us if its link matches the current URL, so we can highlight it
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium ${
                isActive ? 'bg-teal-600 text-white' : 'hover:bg-slate-800'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
