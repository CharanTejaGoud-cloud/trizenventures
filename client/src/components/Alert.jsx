import { AlertCircle, CheckCircle2, Info } from "lucide-react";

const styles = {
  error: {
    wrapper: "border-rose-200 bg-rose-50 text-rose-800",
    Icon: AlertCircle,
  },
  success: {
    wrapper: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Icon: CheckCircle2,
  },
  info: {
    wrapper: "border-sky-200 bg-sky-50 text-sky-800",
    Icon: Info,
  },
};

export default function Alert({ variant = "info", children, className = "" }) {
  const { wrapper, Icon } = styles[variant] || styles.info;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm ${wrapper} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
