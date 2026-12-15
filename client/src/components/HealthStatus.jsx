import { useEffect, useState } from 'react';

// Vite reads this from client/.env when the app starts
const API_URL = import.meta.env.VITE_API_URL;

// Tailwind classes for each status, so the badge color matches its meaning
const badgeStyles = {
  checking: 'bg-slate-200 text-slate-600',
  online: 'bg-green-100 text-green-700',
  offline: 'bg-red-100 text-red-700',
};

// A small component that receives data through "props"
function StatusRow({ label, status }) {
  return (
    <div className="flex items-center justify-between py-3">
      <span className="text-slate-700">{label}</span>
      <span className={`rounded-full px-3 py-1 text-sm font-medium ${badgeStyles[status]}`}>
        {status}
      </span>
    </div>
  );
}

export default function HealthStatus() {
  // useState: a value React remembers. Changing it with the setter re-draws the component.
  const [server, setServer] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [database, setDatabase] = useState('checking');

  // useEffect: run code AFTER the component appears on screen.
  // The empty [] means "only once", not after every re-draw.
  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((response) => response.json()) // works for 200 and 503, both send JSON
      .then((data) => {
        setServer('online');
        setDatabase(data.database === 'up' ? 'online' : 'offline');
      })
      .catch(() => {
        // fetch only fails like this when the server can't be reached at all
        setServer('offline');
        setDatabase('offline');
      });
  }, []);

  return (
    <section className="rounded-xl bg-white p-6 shadow">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
        System status
      </h2>
      {/* divide-y draws a thin line between the rows */}
      <div className="divide-y divide-slate-100">
        <StatusRow label="API server" status={server} />
        <StatusRow label="Database" status={database} />
      </div>
    </section>
  );
}
