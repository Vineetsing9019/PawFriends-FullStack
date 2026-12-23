import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'

// Wraps pages that need a login. adminOnly = only the admin can open it.
export default function Protected({ children, adminOnly = false }) {
  const { user, isAdmin } = useAuth();
  const location = useLocation();

  if (!user) {
    // remember the whole link (with its ?filters) so login brings the visitor back to exactly this page;
    // replace: Back from the login page does not bounce here and back again
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to="/" state={{ notice: 'That page is for admins only.' }} replace />;
  }
  return children;
}
