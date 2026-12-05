import { LayoutDashboard, ClipboardCheck, UserRound } from "lucide-react";

// Sidebar items for the provider area. Keeping them here means every provider
// page shows the same navigation without duplicating icon imports.
export const providerNavItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/profile", label: "My profile", icon: UserRound },
  { to: "/status", label: "Application status", icon: ClipboardCheck },
];
