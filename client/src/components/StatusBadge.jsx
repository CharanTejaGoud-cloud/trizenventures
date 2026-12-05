import { APPLICATION_STATUS } from "../utils/constants";

const styles = {
  [APPLICATION_STATUS.DRAFT]: "bg-slate-100 text-slate-700 ring-slate-200",
  [APPLICATION_STATUS.PENDING]: "bg-amber-50 text-amber-700 ring-amber-200",
  [APPLICATION_STATUS.APPROVED]:
    "bg-emerald-50 text-emerald-700 ring-emerald-200",
  [APPLICATION_STATUS.REJECTED]: "bg-rose-50 text-rose-700 ring-rose-200",
};

const labels = {
  [APPLICATION_STATUS.DRAFT]: "Draft",
  [APPLICATION_STATUS.PENDING]: "Pending review",
  [APPLICATION_STATUS.APPROVED]: "Approved",
  [APPLICATION_STATUS.REJECTED]: "Rejected",
};

export default function StatusBadge({ status = APPLICATION_STATUS.DRAFT }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
        styles[status] || styles[APPLICATION_STATUS.DRAFT]
      }`}
    >
      {labels[status] || status}
    </span>
  );
}
