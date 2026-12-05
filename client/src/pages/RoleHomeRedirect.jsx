import { Navigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { FullPageLoader } from "../components/Spinner";
import { homeForRole } from "../utils/constants";

// Sends "/" to the correct dashboard based on the authenticated role.
export default function RoleHomeRedirect() {
  const { user, initializing } = useAuth();

  if (initializing) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;

  return <Navigate to={homeForRole(user.role)} replace />;
}
