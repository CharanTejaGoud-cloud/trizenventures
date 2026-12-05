import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileText,
  XCircle,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import Alert from "../components/Alert";
import Button from "../components/Button";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import { getApplicationStatus } from "../services/provider.service";
import { APPLICATION_STATUS } from "../utils/constants";
import { providerNavItems } from "../utils/navigation";

const statusContent = {
  [APPLICATION_STATUS.DRAFT]: {
    title: "Your application is still a draft",
    description:
      "Complete your profile, upload an identity document, and submit your application for admin review.",
    Icon: Clock3,
    color: "text-slate-600 bg-slate-100",
  },
  [APPLICATION_STATUS.PENDING]: {
    title: "Your application is under review",
    description:
      "An admin is checking your profile. Editing is locked while the review is in progress.",
    Icon: Clock3,
    color: "text-amber-700 bg-amber-50",
  },
  [APPLICATION_STATUS.APPROVED]: {
    title: "Your application is approved",
    description:
      "You have passed verification and can start receiving service requests.",
    Icon: CheckCircle2,
    color: "text-emerald-700 bg-emerald-50",
  },
  [APPLICATION_STATUS.REJECTED]: {
    title: "Your application needs changes",
    description:
      "Review the admin feedback, update the requested details, and prepare to resubmit.",
    Icon: XCircle,
    color: "text-rose-700 bg-rose-50",
  },
};

const formatDate = (value) => {
  if (!value) return "Not yet";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
};

export default function ApplicationStatusPage() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStatus = async () => {
    setLoading(true);
    setError("");

    try {
      setStatus(await getApplicationStatus());
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const content = status
    ? statusContent[status.applicationStatus] || statusContent[APPLICATION_STATUS.DRAFT]
    : null;

  const decided = status
    ? [APPLICATION_STATUS.APPROVED, APPLICATION_STATUS.REJECTED].includes(
        status.applicationStatus
      )
    : false;

  const steps = status
    ? [
        {
          label: "Profile setup",
          description: "Add your service details, location, and photo.",
          done: status.completionPercent >= 88,
          active: status.canEdit && status.completionPercent < 88,
        },
        {
          label: "Documents and submission",
          description:
            "Upload an identity document, then submit the application for review.",
          done: status.hasIdentityDocument,
          active: status.canEdit,
        },
        {
          label: "Admin review",
          description: "An admin checks your profile and documents.",
          done: decided,
          active: status.applicationStatus === APPLICATION_STATUS.PENDING,
        },
        {
          label: "Decision",
          description: "Your application is approved or returned with feedback.",
          done: decided,
          active: decided,
        },
      ]
    : [];

  return (
    <DashboardLayout
      title="Application status"
      subtitle="See where your onboarding stands and what happens next."
      navItems={providerNavItems}
    >
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Spinner label="Loading application status..." />
        </div>
      ) : error ? (
        <div className="space-y-4">
          <Alert variant="error">{error}</Alert>
          <Button variant="secondary" onClick={loadStatus}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">Current status</p>
                <div className="mt-2">
                  <StatusBadge status={status.applicationStatus} />
                </div>
              </div>
              <span
                className={`inline-flex rounded-xl p-3 ${content.color}`}
                aria-hidden="true"
              >
                <content.Icon className="h-6 w-6" />
              </span>
            </div>

            <h2 className="mt-5 text-lg font-semibold text-slate-900">
              {content.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{content.description}</p>

            <div className="mt-6">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">
                  Profile completion
                </span>
                <span className="font-semibold text-slate-900">
                  {status.completionPercent}%
                </span>
              </div>
              <div
                className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={status.completionPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Profile completion"
              >
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${status.completionPercent}%` }}
                />
              </div>
            </div>

            {status.rejectionRemarks && (
              <Alert variant="error" className="mt-5">
                <span className="font-semibold">Admin feedback: </span>
                {status.rejectionRemarks}
              </Alert>
            )}

            {status.canSubmit && (
              <Alert variant="success" className="mt-5">
                Your profile and identity document are ready. Open Documents to
                submit for review.
              </Alert>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <Button as={Link} to="/profile" variant="primary">
                {status.canEdit ? "Update my profile" : "View my profile"}
              </Button>
              <Button as={Link} to="/documents" variant="secondary">
                {status.canEdit ? "Manage documents" : "View documents"}
              </Button>
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to dashboard
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Review dates</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-slate-500">Submitted for review</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatDate(status.submittedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Last reviewed</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatDate(status.reviewedAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 rounded-lg bg-slate-50 p-3">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <FileText className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Documents
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {status.documentCount} document
                {status.documentCount === 1 ? "" : "s"} uploaded. Identity
                document {status.hasIdentityDocument ? "uploaded" : "required"};
                certificates are optional.
              </p>
              <Link
                to="/documents"
                className="mt-2 inline-flex text-xs font-semibold text-emerald-700 hover:underline"
              >
                {status.canEdit ? "Upload or manage documents" : "View documents"}
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ClipboardCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Onboarding journey
            </h2>

            <ol className="mt-5 grid gap-4 md:grid-cols-4">
              {steps.map((step, index) => (
                <li
                  key={step.label}
                  className={`rounded-xl border p-4 ${
                    step.active
                      ? "border-emerald-200 bg-emerald-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                        step.done || step.active
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {step.done ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <p className="text-sm font-semibold text-slate-900">
                      {step.label}
                    </p>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">{step.description}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}
