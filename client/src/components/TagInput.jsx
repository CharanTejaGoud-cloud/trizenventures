import { useState } from "react";
import { AlertCircle, Plus, X } from "lucide-react";
import { MAX_PROFILE_SKILLS } from "../utils/constants";

export default function TagInput({
  value = [],
  onChange,
  disabled = false,
  error,
  max = MAX_PROFILE_SKILLS,
}) {
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState("");
  const atLimit = value.length >= max;

  const addSkill = () => {
    const skill = draft.trim().replace(/\s+/g, " ");

    if (!skill) return;

    if (skill.length < 2) {
      setLocalError("A skill needs at least 2 characters.");
      return;
    }

    if (skill.length > 50) {
      setLocalError("A skill cannot exceed 50 characters.");
      return;
    }

    if (value.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      setLocalError("That skill is already in the list.");
      return;
    }

    if (atLimit) {
      setLocalError(`You can add at most ${max} skills.`);
      return;
    }

    onChange([...value, skill]);
    setDraft("");
    setLocalError("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addSkill();
      return;
    }

    if (event.key === "Backspace" && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  const removeSkill = (skill) => {
    onChange(value.filter((item) => item !== skill));
    setLocalError("");
  };

  const visibleError = localError || error;

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-700">Skills</span>
        <span className="text-xs text-slate-500">
          {value.length}/{max} added
        </span>
      </div>

      <div
        className={`rounded-lg border bg-white p-2 shadow-sm transition focus-within:ring-2 ${
          visibleError
            ? "border-rose-300 focus-within:border-rose-500 focus-within:ring-rose-100"
            : "border-slate-300 focus-within:border-emerald-500 focus-within:ring-emerald-100"
        }`}
      >
        {value.length > 0 && (
          <ul className="mb-2 flex flex-wrap gap-2">
            {value.map((skill) => (
              <li
                key={skill}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-2.5 pr-1 text-sm text-slate-700"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => removeSkill(skill)}
                  disabled={disabled}
                  className="rounded-full p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label={`Remove ${skill}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setLocalError("");
            }}
            onKeyDown={handleKeyDown}
            disabled={disabled || atLimit}
            placeholder={
              atLimit ? "Skill limit reached" : "e.g. Deep cleaning, wiring"
            }
            aria-label="Add a skill"
            className="min-w-0 flex-1 border-0 bg-transparent px-1.5 py-1.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
          />
          <button
            type="button"
            onClick={addSkill}
            disabled={disabled || atLimit || !draft.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </div>

      {visibleError ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-600">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {visibleError}
        </p>
      ) : (
        <p className="mt-1.5 text-xs text-slate-500">
          Press Enter or comma after each skill. Backspace removes the last one.
        </p>
      )}
    </div>
  );
}
