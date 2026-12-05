import {
  ClipboardCheck,
  ClipboardList,
  FileText,
  LayoutDashboard,
  UserRound,
} from "lucide-react";

// Sidebar items for the provider area. Keeping them here means every provider
// page shows the same navigation without duplicating icon imports.
export const providerNavItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/profile", label: "My profile", icon: UserRound },
  { to: "/documents", label: "Documents", icon: FileText },
  { to: "/status", label: "Application status", icon: ClipboardCheck },
];

export const adminNavItems = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/applications", label: "Applications", icon: ClipboardList },
];
