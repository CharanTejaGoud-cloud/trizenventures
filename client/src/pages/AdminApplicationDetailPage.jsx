import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CheckCircle2,
  FileText,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import Alert from "../components/Alert";
import Button from "../components/Button";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import TextareaField from "../components/TextareaField";
import {
  getAdminApplication,
  reviewApplication,
} from "../services/admin.service";
import {
  APPLICATION_STATUS,
  DOCUMENT_TYPE_LABELS,
} from "../utils/constants";
import { formatBytes, formatDateTime } from "../utils/format";
import { adminNavItems } from "../utils/navigation";

const decisionStyles = {
  approved:
    "border-emerald-300 bg-emerald-50 text-emerald-900 ring-emerald-200",
  rejected: "border-rose-300 bg-rose-50 text-rose-900 ring-rose-200",
};

export default function AdminApplicationDetailPage() {
  const { id } = useParams();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [decision, setDecision] = useState(APPLICATION_STATUS.APPROVED);
  const [remarks, setRemarks] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const loadApplication = async () => {
    setLoading(true);
    setLoadError("");

    try {
      setApplication(await getAdminApplication(id));
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplication();
    // Runs when the route parameter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleReview = async () => {
    setFormError("");
    setSuccessMessage("");

    if (decision === APPLICATION_STATUS.REJECTED && !remarks.trim()) {
      setFormError("Add remarks explaining what the provider needs to change.");
      return;
    }

    setReviewing(true);

    try {
      const updated = await reviewApplication(id, {
        decision,
        remarks: remarks.trim(),
      });
      setApplication(updated);
      setSuccessMessage(
        decision === APPLICATION_STATUS.APPROVED
          ? "Application approved successfully."
          : "Application rejected and feedback sent to the provider."
      );
      setRemarks("");
    } catch (error) {
      setFormError(error.message);
    } finally {
      setReviewing(false);
    }
  };

  const isPending =
    application?.applicationStatus === APPLICATION_STATUS.PENDING;

  return (
    <DashboardLayout
      title="Application detail"
      subtitle="Review the provider's profile, documents, and verification decision."
      navItems={adminNavItems}
    >
      <Link
        to="/admin/applications"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to applications
      </Link>

      {loading ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Spinner label="Loading application..." />
        </div>
      ) : loadError ? (
        <div className="mt-6 space-y-4">
          <Alert variant="error">{loadError}</Alert>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={loadApplication}>
              Try again
            </Button>
            <Button as={Link} to="/admin/applications" variant="ghost">
              Back to applications
            </Button>
          </div>
        </div>
      ) : application ? (
        <>
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-4">
                {application.profilePhoto?.url ? (
                  <img
                    src={application.profilePhoto.url}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
                  />
                ) : (
                  <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <UserRound className="h-8 w-8" aria-hidden="true" />
                  </span>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {application.user.fullName}
                    </h2>
                    <StatusBadge status={application.applicationStatus} />
                  </div>
                  <p className="mt-1 break-all text-sm text-slate-600">
                    {application.user.email}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Registered {formatDateTime(application.user.createdAt)}
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-sm font-medium text-slate-500">
                  Profile completion
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {application.completionPercent}%
                </p>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-slate-500">Submitted</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatDateTime(application.submittedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Last reviewed</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatDateTime(application.reviewedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Verification documents</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {application.documentCount}
                </dd>
              </div>
            </dl>

            {application.applicationStatus === APPLICATION_STATUS.REJECTED &&
              application.rejectionRemarks && (
                <Alert variant="error" className="mt-5">
                  <span className="font-semibold">Rejection remarks: </span>
                  {application.rejectionRemarks}
                </Alert>
              )}
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <BriefcaseBusiness
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  Services and experience
                </h2>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Categories
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {application.serviceCategories.length === 0 ? (
                        <span className="text-sm text-slate-500">None</span>
                      ) : (
                        application.serviceCategories.map((category) => (
                          <span
                            key={category}
                            className="rounded-full bg-sky-50 px-2 py-1 text-xs font-medium text-sky-700 ring-1 ring-inset ring-sky-200"
                          >
                            {category}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Experience
                    </p>
                    <p className="mt-2 text-sm text-slate-800">
                      {application.experienceYears} year
                      {application.experienceYears === 1 ? "" : "s"}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Skills
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {application.skills.length === 0 ? (
                        <span className="text-sm text-slate-500">None</span>
                      ) : (
                        application.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700"
                          >
                            {skill}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Phone className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Contact and location
                </h2>

                <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {application.phone || "Not provided"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Pincode</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {application.serviceLocation?.pincode || "Not provided"}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="flex items-center gap-1 text-slate-500">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      Service location
                    </dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {[
                        application.serviceLocation?.area,
                        application.serviceLocation?.city,
                        application.serviceLocation?.state,
                      ]
                        .filter(Boolean)
                        .join(", ") || "Not provided"}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <ShieldCheck
                      className="h-4 w-4 text-emerald-600"
                      aria-hidden="true"
                    />
                    Verification documents
                  </h2>
                  <span className="text-xs font-medium text-slate-500">
                    {application.documentCount} total
                  </span>
                </div>

                {application.verificationDocuments.length === 0 ? (
                  <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                    No documents were submitted.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {application.verificationDocuments.map((document) => (
                      <li
                        key={document.id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                            <FileText className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-medium text-slate-900">
                                {document.originalName || "Verification document"}
                              </p>
                              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-200">
                                {DOCUMENT_TYPE_LABELS[document.docType] ||
                                  document.docType}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              {formatBytes(document.bytes)} · Uploaded{" "}
                              {formatDateTime(document.uploadedAt)}
                            </p>
                          </div>
                        </div>

                        {document.url ? (
                          <a
                            href={document.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Open document
                          </a>
                        ) : (
                          <span className="text-xs text-slate-500">
                            Link unavailable
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <aside className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">
                  Review decision
                </h2>

                {successMessage && (
                  <Alert variant="success" className="mt-4">
                    {successMessage}
                  </Alert>
                )}

                {isPending ? (
                  <div className="mt-4 space-y-4">
                    <p className="text-sm text-slate-600">
                      Approving unlocks the provider. Rejecting requires feedback
                      and lets the provider edit and resubmit.
                    </p>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDecision(APPLICATION_STATUS.APPROVED);
                          setFormError("");
                        }}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left ring-1 ring-inset transition ${
                          decision === APPLICATION_STATUS.APPROVED
                            ? decisionStyles.approved
                            : "border-slate-200 bg-white text-slate-700 ring-transparent hover:bg-slate-50"
                        }`}
                      >
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          <span className="block text-sm font-semibold">
                            Approve application
                          </span>
                          <span className="mt-0.5 block text-xs opacity-80">
                            The provider is verified and can receive requests.
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDecision(APPLICATION_STATUS.REJECTED);
                          setFormError("");
                        }}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left ring-1 ring-inset transition ${
                          decision === APPLICATION_STATUS.REJECTED
                            ? decisionStyles.rejected
                            : "border-slate-200 bg-white text-slate-700 ring-transparent hover:bg-slate-50"
                        }`}
                      >
                        <XCircle
                          className="mt-0.5 h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          <span className="block text-sm font-semibold">
                            Reject application
                          </span>
                          <span className="mt-0.5 block text-xs opacity-80">
                            Send feedback so the provider can fix and resubmit.
                          </span>
                        </span>
                      </button>
                    </div>

                    <TextareaField
                      label="Remarks"
                      value={remarks}
                      onChange={(event) => {
                        setRemarks(event.target.value);
                        setFormError("");
                      }}
                      error={
                        formError &&
                        decision === APPLICATION_STATUS.REJECTED
                          ? formError
                          : undefined
                      }
                      hint={
                        decision === APPLICATION_STATUS.REJECTED
                          ? "Required. Explain exactly what needs to change."
                          : "Optional when approving."
                      }
                      maxLength={1000}
                      placeholder={
                        decision === APPLICATION_STATUS.REJECTED
                          ? "Describe the issue and what the provider should update."
                          : "Optional internal note."
                      }
                    />

                    {formError &&
                      decision === APPLICATION_STATUS.APPROVED && (
                        <Alert variant="error">{formError}</Alert>
                      )}

                    <Button
                      onClick={handleReview}
                      loading={reviewing}
                      variant={
                        decision === APPLICATION_STATUS.REJECTED
                          ? "danger"
                          : "primary"
                      }
                      className="w-full"
                    >
                      {!reviewing &&
                        (decision === APPLICATION_STATUS.REJECTED ? (
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <CheckCircle2
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        ))}
                      {reviewing
                        ? "Saving decision..."
                        : decision === APPLICATION_STATUS.REJECTED
                          ? "Reject application"
                          : "Approve application"}
                    </Button>
                  </div>
                ) : application.applicationStatus ===
                  APPLICATION_STATUS.APPROVED ? (
                  <Alert variant="success" className="mt-4">
                    <span className="font-semibold">Approved</span>
                    {application.reviewedAt
                      ? ` on ${formatDateTime(application.reviewedAt)}`
                      : ""}
                    . The provider now has verified access.
                  </Alert>
                ) : (
                  <Alert variant="error" className="mt-4">
                    <span className="font-semibold">Rejected</span>
                    {application.reviewedAt
                      ? ` on ${formatDateTime(application.reviewedAt)}`
                      : ""}
                    . The provider can edit and resubmit.
                  </Alert>
                )}
              </section>

              <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Review checklist
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  <li>Check that the identity document matches the profile.</li>
                  <li>Confirm the categories and skills are credible.</li>
                  <li>Use specific remarks when rejecting so the fix is clear.</li>
                </ul>
              </section>
            </aside>
          </div>
        </>
      ) : null}
    </DashboardLayout>
  );
}
