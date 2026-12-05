import { AlertCircle, Check } from "lucide-react";
import {
  MAX_PROFILE_CATEGORIES,
  SERVICE_CATEGORIES,
} from "../utils/constants";

export default function CategoryPicker({
  value = [],
  onChange,
  disabled = false,
  error,
}) {
  const atLimit = value.length >= MAX_PROFILE_CATEGORIES;

  const toggle = (category) => {
    if (value.includes(category)) {
      onChange(value.filter((item) => item !== category));
      return;
    }

    if (!atLimit) {
      onChange([...value, category]);
    }
  };

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-700">
          Service categories
        </span>
        <span className="text-xs text-slate-500">
          {value.length}/{MAX_PROFILE_CATEGORIES} selected
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {SERVICE_CATEGORIES.map((category) => {
          const selected = value.includes(category);

          return (
            <label
              key={category}
              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition ${
                selected
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              } ${
                disabled || (!selected && atLimit)
                  ? "cursor-not-allowed opacity-60"
                  : ""
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={selected}
                disabled={disabled || (!selected && atLimit)}
                onChange={() => toggle(category)}
              />
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                  selected
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-300 bg-white"
                }`}
                aria-hidden="true"
              >
                {selected && <Check className="h-3.5 w-3.5" />}
              </span>
              {category}
            </label>
          );
        })}
      </div>

      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-600">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {error}
        </p>
      ) : (
        <p className="mt-1.5 text-xs text-slate-500">
          Choose up to {MAX_PROFILE_CATEGORIES} categories that describe your work.
        </p>
      )}
    </div>
  );
}
