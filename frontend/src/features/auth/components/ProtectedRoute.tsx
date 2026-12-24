
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthProvider";

type ProtectedRouteProps = {
  requiredRole: "Customer" | "Admin";
};

function ProtectedRoute({ requiredRole }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  // Wait until the backend session check finishes.
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <p className="text-fg-muted">Checking your session...</p>
      </div>
    );
  }

  // Redirect users who are not logged in
  if (!user) {
    return (
      <Navigate to={requiredRole === "Admin" ? "/admin/login" : "/login"} replace
        state={{ from: location }}
      />
    );
  }

  // Reject users who have the wrong role.
  if (user.role !== requiredRole) {
    return (
      <Navigate to={user.role === "Admin" ? "/admin" : "/customer"}
        replace
      />
    );
  }

  // Customer accounts must have a customer profile.
  if (requiredRole === "Customer" && !user.customer_id) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
