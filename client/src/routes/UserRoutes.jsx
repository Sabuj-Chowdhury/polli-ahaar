import { Navigate, useLocation } from "react-router";
import useAdmin from "../hooks/useAdmin";
import useAuth from "../hooks/useAuth";
import LoadingSpinner from "../components/spinner/LoadingSpinner";

const UserRoutes = ({ children }) => {
  const { isAdmin, isLoading } = useAdmin();
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading || isLoading) {
    return <LoadingSpinner />;
  }
  if (user && !isAdmin) {
    return children;
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  // Admins don't use user-only checkout/order pages — fallback redirect
  return <Navigate to="/" replace />;
};

export default UserRoutes;
