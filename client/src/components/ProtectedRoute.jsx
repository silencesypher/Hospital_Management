import { Navigate } from 'react-router';

// Wrap a page with this to allow only logged-in users.
// Not logged in -> send them to /login instead.
// Optional "roles": only these roles may open the page; others go back to the dashboard.
export default function ProtectedRoute({ user, roles, children }) {
  if (!user) {
    // "replace" swaps the history entry, so Back doesn't return to the blocked page
    return <Navigate to="/login" replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  // "children" is whatever was put between <ProtectedRoute> and </ProtectedRoute>
  return children;
}
