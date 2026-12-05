import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  ClipboardCheck,
  FileText,
  Mail,
  UserRound,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatusBadge from "../components/StatusBadge";
import Alert from "../components/Alert";
import Spinner from "../components/Spinner";
import useAuth from "../hooks/useAuth";
import { APPLICATION_STATUS, ROLES } from "../utils/constants";
import { providerNavItems } from "../utils/navigation";

export default function ProviderDashboardPage() {
  const { user, profile } = useAuth();
  const percent = profile?.completionPercent ?? 0;
  const status = profile?.applicationStatus ?? APPLICATION_STATUS.DRAFT;

  return (
    <DashboardLayout
      title={`Welcome, ${user?.fullName?.split(" ")[0] || "Provider"}`}
      subtitle="Track your onboarding progress and application status."
      navItems={providerNavItems}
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

              {status === APPLICATION_STATUS.DRAFT &&
                profile.rejectionRemarks && (
                  <Alert variant="error" className="mt-5">
                    <span className="font-semibold">Previous admin feedback: </span>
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

              {status === APPLICATION_STATUS.DRAFT &&
                !profile.rejectionRemarks &&
                percent === 100 && (
                  <Alert variant="success" className="mt-5">
                    Your profile and identity document are complete. Open
                    Documents to submit for admin review.
                  </Alert>
                )}

              {status === APPLICATION_STATUS.DRAFT &&
                !profile.rejectionRemarks &&
                percent < 100 && (
                  <Alert variant="info" className="mt-5">
                    Complete your profile, upload a profile photo and identity
                    document, then submit for review.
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

      {/* Quick actions */}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Link
          to="/profile"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-300 hover:shadow"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex rounded-lg bg-emerald-50 p-2 text-emerald-700">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">
                Profile details
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Manage your services, skills, experience, location, and photo.
              </p>
            </div>
            <ArrowRight
              className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-4 text-xs font-medium text-emerald-700">
            {percent}% complete · Edit profile
          </p>
        </Link>

        <Link
          to="/documents"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-300 hover:shadow"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex rounded-lg bg-violet-50 p-2 text-violet-700">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">
                Documents and submission
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Upload your identity document, add certificates, and submit for
                review.
              </p>
            </div>
            <ArrowRight
              className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-4 text-xs font-medium text-violet-700">
            Manage verification documents
          </p>
        </Link>

        <Link
          to="/status"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-300 hover:shadow"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex rounded-lg bg-sky-50 p-2 text-sky-700">
                <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">
                Application status
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Follow your review timeline and read any admin feedback.
              </p>
            </div>
            <ArrowRight
              className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-4 text-xs font-medium text-sky-700">
            View current status
          </p>
        </Link>
      </div>
    </DashboardLayout>
  );
}
