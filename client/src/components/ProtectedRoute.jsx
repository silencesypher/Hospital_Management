import { Navigate } from 'react-router';

// Wrap a page with this to allow only logged-in users.
// Not logged in -> send them to /login instead.
export default function ProtectedRoute({ user, children }) {
  if (!user) {
    // "replace" swaps the history entry, so Back doesn't return to the blocked page
    return <Navigate to="/login" replace />;
  }
  // "children" is whatever was put between <ProtectedRoute> and </ProtectedRoute>
  return children;
}
