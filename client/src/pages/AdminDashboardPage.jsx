import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  Users,
  XCircle,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import Alert from "../components/Alert";
import Button from "../components/Button";
import Spinner from "../components/Spinner";
import useAuth from "../hooks/useAuth";
import { getAdminStats } from "../services/admin.service";
import { adminNavItems } from "../utils/navigation";

const statCards = [
  {
    key: "totalProviders",
    label: "Total providers",
    icon: Users,
    color: "text-sky-600 bg-sky-50",
    to: "/admin/applications",
  },
  {
    key: "pending",
    label: "Pending review",
    icon: Clock3,
    color: "text-amber-600 bg-amber-50",
    to: "/admin/applications?status=pending",
  },
  {
    key: "approved",
    label: "Approved",
    icon: CheckCircle2,
    color: "text-emerald-600 bg-emerald-50",
    to: "/admin/applications?status=approved",
  },
  {
    key: "rejected",
    label: "Rejected",
    icon: XCircle,
    color: "text-rose-600 bg-rose-50",
    to: "/admin/applications?status=rejected",
  },
];

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = async () => {
    setLoading(true);
    setError("");

    try {
      setStats(await getAdminStats());
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <DashboardLayout
      title="Admin overview"
      subtitle="Review provider applications and manage verification."
      navItems={adminNavItems}
    >
      {error && (
        <div className="mb-6 space-y-3">
          <Alert variant="error">{error}</Alert>
          <Button variant="secondary" onClick={loadStats}>
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => (
          <Link
            key={stat.key}
            to={stat.to}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow"
          >
            <div className={`inline-flex rounded-lg p-2 ${stat.color}`}>
              <stat.icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-4 text-2xl font-semibold text-slate-900">
              {loading ? "—" : stats?.[stat.key] ?? 0}
            </p>
            <p className="mt-1 text-sm text-slate-600">{stat.label}</p>
            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-slate-400 group-hover:text-emerald-700">
              View applications
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Review queue
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Pending applications are shown first in the review list.
              </p>
            </div>
            <span className="inline-flex rounded-xl bg-amber-50 p-2 text-amber-700">
              <Clock3 className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          {loading ? (
            <div className="mt-5">
              <Spinner label="Loading review queue..." />
            </div>
          ) : (
            <>
              <p className="mt-5 text-3xl font-semibold text-slate-900">
                {stats?.pending ?? 0}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                application{(stats?.pending ?? 0) === 1 ? "" : "s"} waiting for
                a decision.
              </p>
              <Button
                as={Link}
                to="/admin/applications?status=pending"
                className="mt-5"
              >
                Open pending queue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">
            Submission health
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            A live view of the provider review funnel.
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">Submitted</dt>
              <dd className="mt-1 text-2xl font-semibold text-slate-900">
                {loading ? "—" : stats?.submitted ?? 0}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">Reviewed</dt>
              <dd className="mt-1 text-2xl font-semibold text-slate-900">
                {loading ? "—" : stats?.reviewed ?? 0}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">Drafts</dt>
              <dd className="mt-1 text-2xl font-semibold text-slate-900">
                {loading ? "—" : stats?.draft ?? 0}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">
                Approval rate
              </dt>
              <dd className="mt-1 text-2xl font-semibold text-slate-900">
                {loading
                  ? "—"
                  : stats?.approvalRate == null
                    ? "—"
                    : `${stats.approvalRate}%`}
              </dd>
            </div>
          </dl>

          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Approval rate is approved applications divided by reviewed
            applications. Drafts are still being prepared by providers and do
            not appear in the admin queue.
          </p>
          <p className="mt-3 text-xs text-slate-400">
            Signed in as <span className="font-medium">{user?.email}</span>
          </p>
          <Link
            to="/admin/applications"
            className="mt-4 inline-flex text-sm font-semibold text-emerald-700 hover:underline"
          >
            Manage all applications
          </Link>
        </section>
      </div>
    </DashboardLayout>
  );
}
