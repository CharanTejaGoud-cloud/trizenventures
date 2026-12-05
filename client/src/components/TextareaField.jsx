import { forwardRef, useId } from "react";
import { AlertCircle } from "lucide-react";

const TextareaField = forwardRef(function TextareaField(
  { label, error, hint, rows = 4, className = "", ...textareaProps },
  ref
) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>

      <textarea
        id={id}
        ref={ref}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`w-full resize-y rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-2 ${
          error
            ? "border-rose-300 focus:border-rose-500 focus:ring-rose-100"
            : "border-slate-300 focus:border-emerald-500 focus:ring-emerald-100"
        }`}
        {...textareaProps}
      />

      {error ? (
        <p
          id={`${id}-error`}
          className="mt-1.5 flex items-center gap-1 text-xs text-rose-600"
        >
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

export default TextareaField;
