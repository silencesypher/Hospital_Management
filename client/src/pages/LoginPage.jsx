import { useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;

export default function LoginPage() {
  // "Controlled inputs": React state holds what is typed in each field
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState(''); // message shown under the form
  const [loading, setLoading] = useState(false); // true while waiting for the API
  const [loggedInUser, setLoggedInUser] = useState(null); // saved properly in the next step

  async function handleSubmit(event) {
    // Stop the browser's default form behaviour (reloading the page)
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      // response.ok is true only for status 200-299
      if (!response.ok) {
        setError(data.error || 'Login failed');
        return;
      }
      setLoggedInUser(data.user);
    } catch {
      setError('Cannot reach the server. Please try again later.');
    } finally {
      // runs after success, error, or return
      setLoading(false);
    }
  }

  if (loggedInUser) {
    return (
      <div className="rounded-xl bg-white p-6 text-center shadow">
        <p className="text-slate-700">
          Welcome, <strong>{loggedInUser.name}</strong>! You are logged in as{' '}
          <strong>{loggedInUser.role}</strong>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl bg-white p-6 shadow">
      <h2 className="text-lg font-semibold text-slate-800">Sign in</h2>

      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
        />
      </div>

      {/* Only render the error box when there is an error */}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-teal-600 py-2 font-medium text-white hover:bg-teal-700 disabled:opacity-60"
      >
        {loading ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
