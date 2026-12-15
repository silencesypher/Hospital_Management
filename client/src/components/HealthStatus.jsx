import { useEffect, useState } from 'react';

// Vite reads this from client/.env when the app starts
const API_URL = import.meta.env.VITE_API_URL;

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
    <section>
      <h2>System status</h2>
      <p>API server: {server}</p>
      <p>Database: {database}</p>
    </section>
  );
}
