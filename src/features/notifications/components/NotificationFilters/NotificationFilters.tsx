"use client";

import { useState } from "react";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { NOTIFICATION_STRINGS } from "../../constants/notification-strings";
import type {
  NotificationFilterState,
  NotificationReadFilter,
} from "../../types/notification.types";

export interface NotificationFiltersProps {
  filters: NotificationFilterState;
  onApply: (filters: NotificationFilterState) => void;
  onReset: () => void;
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]";

const INPUT_CLASSNAME = [
  "min-h-10 w-full rounded-lg border border-line bg-field px-3 py-2 text-sm text-ink",
  "outline-none transition-colors motion-reduce:transition-none",
  "focus:border-brand focus:ring-2 focus:ring-[var(--primary-emerald-glow)]",
].join(" ");

/**
 * UI-N2 — compact server-side filter toolbar.
 *
 * The controls and query contract are unchanged from the original filters; only
 * the presentation now follows the neutral Operix surface and spacing scale.
 */
export const NotificationFilters = ({ filters, onApply, onReset }: NotificationFiltersProps) => {
  const [draft, setDraft] = useState(filters);

  return (
    <form
      className={[
        "grid gap-3 rounded-[18px] border border-line bg-elevated p-3",
        "shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)]",
        "dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)]",
        "sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto] sm:items-end sm:p-4",
      ].join(" ")}
      onSubmit={(event) => {
        event.preventDefault();
        onApply(draft);
      }}
    >
      <div className="grid gap-1.5">
        <span className="text-[0.72rem] font-semibold text-ink-secondary">
          {NOTIFICATION_STRINGS.filters.readStatusLabel}
        </span>
        <GlideSelect
          options={[
            { value: "ALL", label: NOTIFICATION_STRINGS.filters.all },
            { value: "UNREAD", label: NOTIFICATION_STRINGS.filters.unread },
            { value: "READ", label: NOTIFICATION_STRINGS.filters.read },
          ]}
          value={draft.read}
          onChange={(next) =>
            setDraft((current) => ({
              ...current,
              read: next as NotificationReadFilter,
            }))
          }
          ariaLabel={NOTIFICATION_STRINGS.filters.readStatusLabel}
          variant="field"
          size="auto"
          className="w-full"
          triggerClassName="min-h-10 w-full rounded-lg px-3 py-2 text-sm text-ink"
        />
      </div>

      <label className="grid gap-1.5">
        <span className="text-[0.72rem] font-semibold text-ink-secondary">
          {NOTIFICATION_STRINGS.filters.typeLabel}
        </span>
        <input
          className={INPUT_CLASSNAME}
          placeholder={NOTIFICATION_STRINGS.filters.typePlaceholder}
          value={draft.type}
          onChange={(event) => setDraft((current) => ({ ...current, type: event.target.value }))}
        />
      </label>

      <div className="flex items-end gap-2 sm:justify-end">
        <button
          className={[
            "inline-flex min-h-10 min-w-0 flex-1 items-center justify-center rounded-lg border border-brand",
            "bg-brand px-4 text-sm font-semibold text-ink-inverse",
            "transition-colors motion-reduce:transition-none hover:bg-brand-hover",
            FOCUS_RING,
            "sm:flex-none",
          ].join(" ")}
          type="submit"
        >
          {NOTIFICATION_STRINGS.filters.apply}
        </button>
        <button
          className={[
            "inline-flex min-h-10 min-w-0 flex-1 items-center justify-center rounded-lg border border-line",
            "bg-elevated px-4 text-sm font-semibold text-ink",
            "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover",
            FOCUS_RING,
            "sm:flex-none",
          ].join(" ")}
          type="button"
          onClick={() => {
            setDraft({ read: "ALL", type: "" });
            onReset();
          }}
        >
          {NOTIFICATION_STRINGS.filters.reset}
        </button>
      </div>
    </form>
  );
};
