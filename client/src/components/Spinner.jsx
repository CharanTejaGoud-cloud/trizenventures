import { Loader2 } from "lucide-react";

export default function Spinner({ label = "Loading", className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2 text-sm text-slate-500 ${className}`}>
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function FullPageLoader({ label = "Checking your session..." }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <Spinner label={label} />
    </div>
  );
}
