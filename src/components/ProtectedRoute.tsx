import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  adminOnly?: boolean;
}

export const ProtectedRoute = ({ children, adminOnly = false }: ProtectedRouteProps) => {
  const { user, isAdmin, loading } = useAuth();

  // If auth state still loading, show spinner
  if (loading) {
    return (
      <div className="min-h-screen dark flex items-center justify-center">
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // If this route requires admin, but we haven't resolved admin status yet,
  // show a loading state instead of immediately redirecting to avoid a
  // flash of navigation while roles are being fetched.
  if (adminOnly && isAdmin === null) {
    return (
      <div className="min-h-screen dark flex items-center justify-center">
        <div className="animate-pulse">Checking permissions...</div>
      </div>
    );
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
