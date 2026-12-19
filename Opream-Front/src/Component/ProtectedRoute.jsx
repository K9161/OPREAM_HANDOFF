import { Navigate, useLocation } from "react-router-dom";
import { getUserRole, normalizeRole } from "../services/authRoles";

export default function ProtectedRoute({
  userData,
  loading = false,
  allowedRoles,
  requiredPermission,
  children,
}) {
  const location = useLocation();

  // Wait for the saved session to be checked before redirecting.
  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" role="status">
        <p className="text-sm text-slate-500">Loading your session...</p>
      </div>
    );
  }

  if (!userData) {
    const returnUrl = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`/login?returnUrl=${encodeURIComponent(returnUrl)}`} replace />;
  }

  const role = normalizeRole(getUserRole(userData));
  const isCollegeAdmin = role === "college_admin";

  if (allowedRoles?.length) {
    const allowed = allowedRoles.map(normalizeRole);

    if (!isCollegeAdmin && !allowed.includes(role)) {
      return <Navigate to="/" replace />;
    }
  }

  if (
    !isCollegeAdmin &&
    requiredPermission &&
    !userData.permissions?.includes(requiredPermission)
  ) {
    return <Navigate to="/" replace />;
  }

  return children;
}
