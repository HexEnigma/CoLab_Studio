import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

function hasValidAccessToken(token) {
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return !payload.exp || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export default function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const logout = useAuthStore((state) => state.logout);
  const location = useLocation();
  const valid = isAuthenticated && hasValidAccessToken(accessToken);

  if (!valid) {
    if (isAuthenticated) logout();
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
