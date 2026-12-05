import {
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  Users,
  XCircle,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import useAuth from "../hooks/useAuth";

const navItems = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
];

const stats = [
  { label: "Total providers", icon: Users, color: "text-sky-600 bg-sky-50" },
  { label: "Pending", icon: Clock3, color: "text-amber-600 bg-amber-50" },
  {
    label: "Approved",
    icon: CheckCircle2,
    color: "text-emerald-600 bg-emerald-50",
  },
  { label: "Rejected", icon: XCircle, color: "text-rose-600 bg-rose-50" },
];

export default function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <DashboardLayout
      title="Admin overview"
      subtitle="Review provider applications and manage verification."
      navItems={navItems}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <section
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className={`inline-flex rounded-lg p-2 ${stat.color}`}>
              <stat.icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-4 text-2xl font-semibold text-slate-400">—</p>
            <p className="mt-1 text-sm text-slate-600">{stat.label}</p>
            <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Live stats in Phase 4
            </p>
          </section>
        ))}
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Admin access verified</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          You are logged in as <span className="font-medium">{user?.email}</span>.
          Backend role middleware protects every admin endpoint; the numbers
          above are placeholders until the review endpoints are implemented in
          Phase 4.
        </p>
      </section>
    </DashboardLayout>
  );
}
