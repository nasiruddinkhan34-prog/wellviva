import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getSession } from "../utils/auth";

const ADMIN_ROLES = new Set(["admin", "super_admin"]);

export default function ProtectedRoute({ children, role }) {
  const location = useLocation();
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  const activeUser = user || getSession()?.user || null;

  if (!activeUser) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const userRole = String(activeUser.role || "").toLowerCase();
  const requiredRoles = Array.isArray(role)
    ? role.map((r) => String(r).toLowerCase())
    : role
      ? [String(role).toLowerCase()]
      : [];

  if (requiredRoles.length > 0) {
    const isAllowed = requiredRoles.some((reqRole) =>
      reqRole === "admin" ? ADMIN_ROLES.has(userRole) : userRole === reqRole
    );

    if (!isAllowed) {
      return <Navigate to="/" replace />;
    }
  }

  return children;
}