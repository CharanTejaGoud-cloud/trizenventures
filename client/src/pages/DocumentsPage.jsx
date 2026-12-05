import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Circle,
  FileText,
  FileUp,
  LockKeyhole,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import Alert from "../components/Alert";
import Button from "../components/Button";
import SelectField from "../components/SelectField";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import useAuth from "../hooks/useAuth";
import {
  deleteVerificationDocument,
  getApplicationStatus,
  getMyProfile,
  submitApplication,
  uploadVerificationDocument,
} from "../services/provider.service";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  APPLICATION_STATUS,
  DOCUMENT_TYPE_LABELS,
  DOCUMENT_TYPE_OPTIONS,
  DOCUMENT_TYPES,
  MAX_DOCUMENT_BYTES,
} from "../utils/constants";
import { formatBytes, formatDate } from "../utils/format";
import { providerNavItems } from "../utils/navigation";

export default function DocumentsPage() {
  const { refreshProfile } = useAuth();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [docType, setDocType] = useState(DOCUMENT_TYPES.IDENTITY);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [actionError, setActionError] = useState("");
  const [actionDetails, setActionDetails] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");

  const resetInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const showError = (error) => {
    setSuccessMessage("");
    setActionError(error.message);
    setActionDetails(error.errors?.map((item) => item.message) || []);
  };

  const loadPage = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const [nextProfile, nextStatus] = await Promise.all([
        getMyProfile(),
        getApplicationStatus(),
      ]);
      setProfile(nextProfile);
      setStatus(nextStatus);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPage();
    // Runs once on mount; loadPage is intentionally not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyProfileChange = async (updatedProfile) => {
    setProfile(updatedProfile);

    try {
      setStatus(await getApplicationStatus());
    } catch {
      // The profile update already succeeded; the next page load can refresh status.
    }

    await refreshProfile().catch(() => {});
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setActionError("");
    setActionDetails([]);
    setSuccessMessage("");

    if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) {
      setActionError("Choose a JPG, PNG, WebP, or PDF document.");
      resetInput();
      return;
    }

    if (file.size > MAX_DOCUMENT_BYTES) {
      setActionError("The document must be 5 MB or smaller.");
      resetInput();
      return;
    }

    setSelectedFile(file);
  };

  const cancelSelection = () => {
    setSelectedFile(null);
    resetInput();
    setActionError("");
    setActionDetails([]);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setActionError("");
    setActionDetails([]);
    setSuccessMessage("");

    try {
      const updated = await uploadVerificationDocument(selectedFile, docType);
      await applyProfileChange(updated);
      setSuccessMessage("Verification document uploaded.");
      setSelectedFile(null);
      resetInput();
    } catch (error) {
      showError(error);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (document) => {
    const confirmed = window.confirm(
      "Delete this verification document? This cannot be undone."
    );
    if (!confirmed) return;

    setDeletingId(document.id);
    setActionError("");
    setActionDetails([]);
    setSuccessMessage("");

    try {
      const updated = await deleteVerificationDocument(document.id);
      await applyProfileChange(updated);
      setSuccessMessage("Verification document deleted.");
    } catch (error) {
      showError(error);
    } finally {
      setDeletingId("");
    }
  };

  const handleSubmit = async () => {
    const confirmed = window.confirm(
      "Submit your application for admin review? Editing will be locked until the review is complete."
    );
    if (!confirmed) return;

    setSubmitting(true);
    setActionError("");
    setActionDetails([]);
    setSuccessMessage("");

    try {
      const updated = await submitApplication();
      await applyProfileChange(updated);
      setSuccessMessage(
        "Application submitted. An admin will review your profile and documents."
      );
    } catch (error) {
      showError(error);
    } finally {
      setSubmitting(false);
    }
  };

  const documents = profile?.verificationDocuments || [];
  const locked = profile ? !profile.canEdit : false;
  const statusValue = profile?.applicationStatus || APPLICATION_STATUS.DRAFT;
  const hasIdentity = Boolean(profile?.hasIdentityDocument);
  const canSubmit = Boolean(status?.canSubmit) && !locked;
  const blockers = status?.submitBlockers || [];

  const checklist = [
    {
      label: "Profile 100% complete",
      done: profile?.completionPercent === 100,
    },
    { label: "Identity document uploaded", done: hasIdentity },
    { label: "Application editable", done: Boolean(status?.canEdit) },
  ];

  return (
    <DashboardLayout
      title="Verification documents"
      subtitle="Upload private identity and certificate documents, then submit for review."
      navItems={providerNavItems}
    >
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Spinner label="Loading your documents..." />
        </div>
      ) : loadError ? (
        <div className="space-y-4">
          <Alert variant="error">{loadError}</Alert>
          <Button variant="secondary" onClick={loadPage}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  Application status
                </p>
                <div className="mt-2">
                  <StatusBadge status={statusValue} />
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-slate-500">
                  Profile completion
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {profile.completionPercent}%
                </p>
              </div>
            </div>

            <div
              className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={profile.completionPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completion"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${profile.completionPercent}%` }}
              />
            </div>

            <p className="mt-3 text-xs text-slate-500">
              {documents.length} document{documents.length === 1 ? "" : "s"}{" "}
              uploaded · Identity document{" "}
              {hasIdentity ? "uploaded" : "required"}
            </p>

            {locked && (
              <Alert
                variant={statusValue === APPLICATION_STATUS.APPROVED ? "success" : "info"}
                className="mt-5"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                  {statusValue === APPLICATION_STATUS.APPROVED
                    ? "Approved applications are locked."
                    : "Your application is under review."}
                </span>{" "}
                {statusValue === APPLICATION_STATUS.APPROVED
                  ? "Documents can still be viewed but not changed."
                  : "Uploads and deletions are disabled until an admin makes a decision."}
              </Alert>
            )}
          </section>

          {actionError && (
            <Alert variant="error" className="mt-6">
              <p>{actionError}</p>
              {actionDetails.length > 0 && (
                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                  {actionDetails.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
            </Alert>
          )}
          {successMessage && (
            <Alert variant="success" className="mt-6">
              {successMessage}
            </Alert>
          )}

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <FileUp className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Upload a document
                  </h2>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  JPG, PNG, WebP, or PDF · max 5 MB. Documents are stored as
                  private Cloudinary assets.
                </p>

                {locked ? (
                  <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                    Document uploads are disabled while this application is
                    locked.
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <SelectField
                      label="Document type"
                      value={docType}
                      onChange={(event) => setDocType(event.target.value)}
                      hint="Identity documents are required. Certificates are optional."
                    >
                      {DOCUMENT_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </SelectField>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFile}
                      className="sr-only"
                      aria-label="Choose a verification document"
                    />

                    {selectedFile ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <FileText
                              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900">
                                {selectedFile.name}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-600">
                                {formatBytes(selectedFile.size)} ·{" "}
                                {DOCUMENT_TYPE_LABELS[docType]}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={cancelSelection}
                            disabled={uploading}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-700"
                            aria-label="Cancel document selection"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <Button
                          onClick={handleUpload}
                          loading={uploading}
                          className="mt-4 w-full"
                        >
                          {!uploading && (
                            <Upload className="h-4 w-4" aria-hidden="true" />
                          )}
                          {uploading ? "Uploading..." : "Upload document"}
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="secondary"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full"
                      >
                        <FileUp className="h-4 w-4" aria-hidden="true" />
                        Choose document
                      </Button>
                    )}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Uploaded documents
                  </h2>
                  <span className="text-xs font-medium text-slate-500">
                    {documents.length} total
                  </span>
                </div>

                {documents.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-6 text-center">
                    <FileText
                      className="mx-auto h-8 w-8 text-slate-300"
                      aria-hidden="true"
                    />
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      No documents uploaded yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Start with a government-issued identity document.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {documents.map((document) => (
                      <li
                        key={document.id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:justify-between"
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
                              {formatDate(document.uploadedAt)}
                            </p>
                            {document.url ? (
                              <a
                                href={document.url}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 inline-flex text-xs font-semibold text-emerald-700 hover:underline"
                              >
                                View document
                              </a>
                            ) : (
                              <p className="mt-2 text-xs text-slate-500">
                                Link unavailable. Reload the page to try again.
                              </p>
                            )}
                          </div>
                        </div>

                        {!locked && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(document)}
                            loading={deletingId === document.id}
                            className="self-start text-rose-600 hover:bg-rose-50"
                          >
                            {deletingId !== document.id && (
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            )}
                            Delete
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <aside className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <Send className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Submit for review
                  </h2>
                </div>

                {statusValue === APPLICATION_STATUS.PENDING ? (
                  <Alert variant="info" className="mt-4">
                    Your application is under review. You will regain editing
                    access if an admin requests changes.
                  </Alert>
                ) : statusValue === APPLICATION_STATUS.APPROVED ? (
                  <Alert variant="success" className="mt-4">
                    Your application is approved. No further action is needed.
                  </Alert>
                ) : (
                  <>
                    <p className="mt-1 text-sm text-slate-600">
                      Submission locks your profile and documents until an admin
                      makes a decision.
                    </p>

                    {statusValue === APPLICATION_STATUS.REJECTED &&
                      profile.rejectionRemarks && (
                        <Alert variant="error" className="mt-4">
                          <span className="font-semibold">Admin feedback: </span>
                          {profile.rejectionRemarks}
                        </Alert>
                      )}

                    <ul className="mt-4 space-y-2">
                      {checklist.map((item) => (
                        <li
                          key={item.label}
                          className="flex items-center gap-2 text-sm"
                        >
                          {item.done ? (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-emerald-600"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="h-4 w-4 shrink-0 text-slate-300"
                              aria-hidden="true"
                            />
                          )}
                          <span
                            className={
                              item.done ? "text-slate-700" : "text-slate-500"
                            }
                          >
                            {item.label}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {!canSubmit && blockers.length > 0 && (
                      <div className="mt-4 rounded-lg bg-slate-50 p-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Still needed
                        </p>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
                          {blockers.map((blocker) => (
                            <li key={blocker}>{blocker}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {canSubmit && (
                      <Alert variant="success" className="mt-4">
                        Your profile and identity document are ready.
                      </Alert>
                    )}

                    <Button
                      onClick={handleSubmit}
                      loading={submitting}
                      disabled={!canSubmit}
                      className="mt-4 w-full"
                    >
                      {!submitting && (
                        <Send className="h-4 w-4" aria-hidden="true" />
                      )}
                      {submitting ? "Submitting..." : "Submit for review"}
                    </Button>
                  </>
                )}

                <Link
                  to="/status"
                  className="mt-4 inline-flex text-xs font-semibold text-emerald-700 hover:underline"
                >
                  View application status
                </Link>
              </section>

              <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ShieldCheck
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  Private document handling
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Admins receive a short-lived signed link to each document.
                  Files are not written to the server disk and are not exposed
                  as public profile images.
                </p>
              </section>
            </aside>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
