import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../features/auth/AuthContext";
import { LogoLoader } from "../ui/LogoLoader";

export function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <LogoLoader fullscreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.is_first_login && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }

  if (roles && roles.length && !roles.includes(user.role)) {
    return <Navigate to="/register" replace />;
  }

  return children;
}
