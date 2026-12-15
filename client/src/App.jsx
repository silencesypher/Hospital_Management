import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router';
import LoginPage from './pages/LoginPage.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import UsersPage from './pages/UsersPage.jsx';
import ChangePasswordPage from './pages/ChangePasswordPage.jsx';
import PatientsPage from './pages/PatientsPage.jsx';
import PatientDetailsPage from './pages/PatientDetailsPage.jsx';
import DoctorsPage from './pages/DoctorsPage.jsx';
import AppointmentsPage from './pages/AppointmentsPage.jsx';
import HealthStatus from './components/HealthStatus.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import { getToken, clearToken } from './lib/auth.js';

const API_URL = import.meta.env.VITE_API_URL;

// A component is a function that returns what should appear on screen (JSX)
export default function App() {
  // App owns "who is logged in", so every page below it can use it
  const [user, setUser] = useState(null);
  // true while we check a saved token, so the login form doesn't flash on reload
  const [checkingSession, setCheckingSession] = useState(true);

  // On page load: if a token was saved earlier, ask the API who it belongs to
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }

    fetch(`${API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => {
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        } else if (response.status === 401) {
          clearToken(); // expired, fake, or the account was disabled
        }
      })
      .catch(() => {
        // server unreachable: keep the token and just show the login form
      })
      .finally(() => setCheckingSession(false));
  }, []);

  function handleLogout() {
    clearToken();
    setUser(null); // ProtectedRoute then sends us to /login
  }

  if (checkingSession) {
    return <p className="p-16 text-center text-slate-500">Loading…</p>;
  }

  // Routes shows the first Route whose "path" matches the current URL
  return (
    <Routes>
      <Route
        path="/login"
        element={
          // Already logged in? Go straight to the home page
          user ? (
            <Navigate to="/" replace />
          ) : (
            <div className="min-h-screen bg-slate-100 px-4 py-16">
              <div className="mx-auto max-w-md space-y-6">
                <h1 className="text-center text-2xl font-bold text-slate-800">
                  Hospital Management System
                </h1>
                <LoginPage onLogin={setUser} />
                <HealthStatus />
              </div>
            </div>
          )
        }
      />

      {/* A "layout route": it has no path of its own. It draws AppLayout,
          and AppLayout's <Outlet> shows whichever child route matches. */}
      <Route
        element={
          <ProtectedRoute user={user}>
            <AppLayout user={user} onLogout={handleLogout} />
          </ProtectedRoute>
        }
      >
        {/* "index" = the child shown at the parent's own URL, here "/" */}
        <Route index element={<HomePage />} />
        <Route
          path="users"
          element={
            <ProtectedRoute user={user} roles={['ADMIN']}>
              <UsersPage />
            </ProtectedRoute>
          }
        />
        <Route path="patients" element={<PatientsPage />} />
        {/* ":patientNo" is a URL parameter, read with useParams() */}
        <Route path="patients/:patientNo" element={<PatientDetailsPage />} />
        <Route path="doctors" element={<DoctorsPage />} />
        <Route
          path="appointments"
          element={
            <ProtectedRoute user={user} roles={['ADMIN', 'RECEPTIONIST', 'DOCTOR']}>
              <AppointmentsPage />
            </ProtectedRoute>
          }
        />
        <Route path="change-password" element={<ChangePasswordPage />} />
        {/* "*" matches any URL not listed above */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
