"use client";

import { taskHelper } from "./task-form-surface";

export interface TaskToggleProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  note?: string;
  disabled?: boolean;
}

/**
 * Switch-styled checkbox.
 *
 * The whole row is a single native `<label for>`, so the visual track and thumb
 * are part of the clickable label hit area instead of being inert decoration.
 * It stays a native `type="checkbox"` so the accessible role, Space toggling and
 * the existing `getByRole("checkbox")` contract survive. `aria-label` keeps the
 * accessible name exactly the label text (never the note).
 */
export const TaskToggle = ({
  id,
  checked,
  onChange,
  label,
  note,
  disabled = false,
}: TaskToggleProps) => (
  <label
    htmlFor={id}
    className={`flex items-start justify-between gap-3 ${
      disabled ? "cursor-not-allowed" : "cursor-pointer"
    }`}
  >
    <span className="min-w-0">
      <span className="block text-[12px] leading-tight font-semibold text-ink">{label}</span>
      {note ? <span className={`mt-0.5 block ${taskHelper}`}>{note}</span> : null}
    </span>
    <span className="relative mt-0.5 inline-flex shrink-0 items-center">
      <input
        id={id}
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="block h-[22px] w-[40px] rounded-full border border-line-strong bg-(--bg-muted) transition-colors peer-checked:border-brand peer-checked:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-[3px] size-4 -translate-y-1/2 rounded-full bg-ink-secondary shadow-sm transition-transform peer-checked:translate-x-[18px] peer-checked:bg-ink-onbrand"
      />
    </span>
  </label>
);
