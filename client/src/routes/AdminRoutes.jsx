import { Navigate, useLocation } from "react-router";
import useAdmin from "../hooks/useAdmin";
import useAuth from "../hooks/useAuth";
import LoadingSpinner from "../components/spinner/LoadingSpinner";

const AdminRoutes = ({ children }) => {
  const { isAdmin, isLoading } = useAdmin();
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading || isLoading) {
    return <LoadingSpinner />;
  }
  if (user && isAdmin) {
    return children;
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  // Logged-in non-admin (or admin check failed) — fallback redirect, no loops
  return <Navigate to="/" replace />;
};

export default AdminRoutes;
