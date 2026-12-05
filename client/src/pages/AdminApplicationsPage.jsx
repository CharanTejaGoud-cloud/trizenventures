import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  FileText,
  Inbox,
  UserRound,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import Alert from "../components/Alert";
import Button from "../components/Button";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import { getAdminApplications } from "../services/admin.service";
import { APPLICATION_STATUS } from "../utils/constants";
import { formatDate } from "../utils/format";
import { adminNavItems } from "../utils/navigation";

const filters = [
  { value: "", label: "All submitted" },
  { value: APPLICATION_STATUS.PENDING, label: "Pending" },
  { value: APPLICATION_STATUS.APPROVED, label: "Approved" },
  { value: APPLICATION_STATUS.REJECTED, label: "Rejected" },
];

export default function AdminApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") || "";

  const [data, setData] = useState({ applications: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadApplications = async () => {
    setLoading(true);
    setError("");

    try {
      setData(await getAdminApplications(status));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
    // loadApplications is intentionally tied only to the selected status.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const setFilter = (value) => {
    if (value) setSearchParams({ status: value });
    else setSearchParams({});
  };

  return (
    <DashboardLayout
      title="Provider applications"
      subtitle="Review submitted profiles and make approval decisions."
      navItems={adminNavItems}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {filters.map((filter) => (
            <button
              key={filter.value || "all"}
              type="button"
              onClick={() => setFilter(filter.value)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                status === filter.value
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <p className="text-sm text-slate-500">
          {data.total} application{data.total === 1 ? "" : "s"}
        </p>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Draft applications are only visible to their providers until they are
        submitted.
      </p>

      {loading ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Spinner label="Loading applications..." />
        </div>
      ) : error ? (
        <div className="mt-6 space-y-4">
          <Alert variant="error">{error}</Alert>
          <Button variant="secondary" onClick={loadApplications}>
            Try again
          </Button>
        </div>
      ) : data.applications.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
          <Inbox className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <h2 className="mt-4 text-sm font-semibold text-slate-900">
            No applications in this view
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            New submissions will appear here as providers complete onboarding.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {data.applications.map((application) => (
            <Link
              key={application.id}
              to={`/admin/applications/${application.id}`}
              className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  {application.profilePhoto?.url ? (
                    <img
                      src={application.profilePhoto.url}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                      <UserRound className="h-6 w-6" aria-hidden="true" />
                    </span>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-semibold text-slate-900">
                        {application.user.fullName}
                      </h2>
                      <StatusBadge status={application.applicationStatus} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {application.user.email}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        {application.documentCount} document
                        {application.documentCount === 1 ? "" : "s"}
                      </span>
                      <span>
                        Submitted {formatDate(application.submittedAt)}
                      </span>
                      <span>{application.experienceYears} years experience</span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {application.serviceCategories.map((category) => (
                        <span
                          key={category}
                          className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          {category}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  {application.applicationStatus === APPLICATION_STATUS.PENDING
                    ? "Review application"
                    : "View application"}
                  <ArrowRight
                    className="h-4 w-4 transition group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
