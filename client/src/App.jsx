import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProviderDashboardPage from "./pages/ProviderDashboardPage";
import ProfilePage from "./pages/ProfilePage";
import DocumentsPage from "./pages/DocumentsPage";
import ApplicationStatusPage from "./pages/ApplicationStatusPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminApplicationsPage from "./pages/AdminApplicationsPage";
import AdminApplicationDetailPage from "./pages/AdminApplicationDetailPage";
import RoleHomeRedirect from "./pages/RoleHomeRedirect";
import NotFoundPage from "./pages/NotFoundPage";
import { ROLES } from "./utils/constants";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<RoleHomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Provider-only routes */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.PROVIDER]} />}>
            <Route path="/dashboard" element={<ProviderDashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/status" element={<ApplicationStatusPage />} />
          </Route>

          {/* Admin-only routes */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route
              path="/admin/applications"
              element={<AdminApplicationsPage />}
            />
            <Route
              path="/admin/applications/:id"
              element={<AdminApplicationDetailPage />}
            />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
