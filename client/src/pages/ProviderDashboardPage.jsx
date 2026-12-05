import {
  BadgeCheck,
  FileText,
  LayoutDashboard,
  Mail,
  UserRound,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatusBadge from "../components/StatusBadge";
import Alert from "../components/Alert";
import Spinner from "../components/Spinner";
import useAuth from "../hooks/useAuth";
import {
  APPLICATION_STATUS,
  ROLES,
} from "../utils/constants";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
];

export default function ProviderDashboardPage() {
  const { user, profile } = useAuth();
  const percent = profile?.completionPercent ?? 0;
  const status = profile?.applicationStatus ?? APPLICATION_STATUS.DRAFT;

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName?.split(" ")[0] || "Provider"}`}
      subtitle="Track your onboarding progress and application status."
      navItems={navItems}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Status card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Application status
              </p>
              <div className="mt-2">
                <StatusBadge status={status} />
              </div>
            </div>
            <BadgeCheck className="h-10 w-10 text-emerald-500" aria-hidden="true" />
          </div>

          {!profile ? (
            <div className="mt-6">
              <Spinner label="Loading profile summary..." />
            </div>
          ) : (
            <>
              <div className="mt-6 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">
                  Profile completion
                </span>
                <span className="font-semibold text-slate-900">{percent}%</span>
              </div>
              <div
                className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Profile completion"
              >
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${percent}%` }}
                />
              </div>

              {status === APPLICATION_STATUS.REJECTED &&
                profile.rejectionRemarks && (
                  <Alert variant="error" className="mt-5">
                    <span className="font-semibold">Admin remarks: </span>
                    {profile.rejectionRemarks}
                  </Alert>
                )}

              {status === APPLICATION_STATUS.APPROVED && (
                <Alert variant="success" className="mt-5">
                  Your application is approved. You can now start receiving
                  service requests.
                </Alert>
              )}

              {status === APPLICATION_STATUS.PENDING && (
                <Alert variant="info" className="mt-5">
                  Your application is under review. Editing is locked until an
                  admin makes a decision.
                </Alert>
              )}
            </>
          )}
        </section>

        {/* Account card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Account</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <UserRound className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <div>
                <dt className="text-slate-500">Full name</dt>
                <dd className="font-medium text-slate-900">{user?.fullName}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="break-all font-medium text-slate-900">
                  {user?.email}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BadgeCheck
                className="mt-0.5 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <div>
                <dt className="text-slate-500">Role</dt>
                <dd className="font-medium capitalize text-slate-900">
                  {user?.role === ROLES.PROVIDER ? "Service provider" : user?.role}
                </dd>
              </div>
            </div>
          </dl>
        </section>
      </div>

      {/* Phase placeholder */}
      <section className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-6">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-5 w-5 text-slate-400" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Profile and documents
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              In Phase 3 this area will contain the profile completion form,
              service categories, location, photo upload, and verification
              documents. The completion indicator above is already calculated
              from your real profile record.
            </p>
          </div>
        </div>
      </section>
    </DashboardLayout>
  );
}
