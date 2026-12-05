import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Inbox,
  Search,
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

const APPLICATIONS_PER_PAGE = 10;

const filters = [
  { value: "", label: "All submitted" },
  { value: APPLICATION_STATUS.PENDING, label: "Pending" },
  { value: APPLICATION_STATUS.APPROVED, label: "Approved" },
  { value: APPLICATION_STATUS.REJECTED, label: "Rejected" },
];

export default function AdminApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") || "";
  const search = searchParams.get("search") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [searchInput, setSearchInput] = useState(search);
  const [data, setData] = useState({
    applications: [],
    total: 0,
    page: 1,
    limit: APPLICATIONS_PER_PAGE,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadApplications = async () => {
    setLoading(true);
    setError("");

    try {
      setData(
        await getAdminApplications({
          status,
          search,
          page,
          limit: APPLICATIONS_PER_PAGE,
        })
      );
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    loadApplications();
    // loadApplications is intentionally tied to the URL query state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, search, page]);

  const applyQuery = ({
    nextStatus = status,
    nextSearch = search,
    nextPage = 1,
  }) => {
    const next = new URLSearchParams();

    if (nextStatus) next.set("status", nextStatus);
    if (nextSearch) next.set("search", nextSearch);
    if (nextPage > 1) next.set("page", String(nextPage));

    setSearchParams(next);
  };

  const setFilter = (value) => {
    applyQuery({ nextStatus: value, nextPage: 1 });
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    applyQuery({ nextSearch: searchInput.trim(), nextPage: 1 });
  };

  const clearSearch = () => {
    setSearchInput("");
    applyQuery({ nextSearch: "", nextPage: 1 });
  };

  const startResult =
    data.total === 0 ? 0 : (data.page - 1) * data.limit + 1;
  const endResult =
    data.total === 0 ? 0 : Math.min(data.page * data.limit, data.total);

  return (
    <DashboardLayout
      title="Provider applications"
      subtitle="Review submitted profiles and make approval decisions."
      navItems={adminNavItems}
    >
      <div className="space-y-4">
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
            {search ? ` matching “${search}”` : ""}
          </p>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1 sm:max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by provider name or email"
              aria-label="Search applications"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" variant="secondary">
              Search
            </Button>
            {search && (
              <Button type="button" variant="ghost" onClick={clearSearch}>
                Clear
              </Button>
            )}
          </div>
        </form>

        <p className="text-xs text-slate-500">
          Draft applications are only visible to their providers until they are
          submitted. Search matches the provider's name or email.
        </p>
      </div>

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
            {search ? "No matching applications" : "No applications in this view"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {search
              ? `No provider name or email matches “${search}”. Try a different search or clear the filter.`
              : "New submissions will appear here as providers complete onboarding."}
          </p>
        </div>
      ) : (
        <>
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
                    {application.applicationStatus ===
                    APPLICATION_STATUS.PENDING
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

          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Showing {startResult}–{endResult} of {data.total}
            </p>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <Button
                variant="secondary"
                size="sm"
                disabled={data.page <= 1}
                onClick={() => applyQuery({ nextPage: data.page - 1 })}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="text-sm font-medium text-slate-600">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={data.page >= data.totalPages}
                onClick={() => applyQuery({ nextPage: data.page + 1 })}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
