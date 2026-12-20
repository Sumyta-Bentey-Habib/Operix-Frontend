"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CalendarIcon, ChevronDownIcon, ClockIcon } from "@/components/icons";
import { GlideSelect, type GlideSelectOption } from "@/components/ui/GlideSelect";
import { CalendarPopover, calendarPanel, cn, SmoothCalendar } from "@/components/ui/SmoothCalendar";
import { ACTIVITY_STRINGS } from "../../constants/activity-strings";
import {
  composeActivityLocalDateTime,
  formatActivityLocalDateKey,
  parseActivityLocalDateTime,
  parseActivityLocalDateTimeParts,
} from "../../utils/activity-datetime";
import {
  formatActivityFilterDate,
  formatActivityFilterDateTime,
} from "../../utils/activity-display";
import { FILTER_CONTROL_ACTIVE_CLASS, FOCUS_RING } from "../ActivityFeed/ActivityWorkspaceParts";

export interface ActivityDateTimeFilterProps {
  /** Visible filter label, also used for the accessible control names. */
  label: string;
  /** Local `YYYY-MM-DDTHH:mm` value, or `""` when unset. */
  value: string;
  onChange: (value: string) => void;
}

const DATE_TIME_CONTROL_CLASS = [
  "flex h-10 w-full min-w-0 items-center gap-1 rounded-[12px] border border-line bg-elevated px-2 sm:w-auto",
  "transition-[border-color,box-shadow,background-color] motion-reduce:transition-none",
  "focus-within:border-brand focus-within:ring-2 focus-within:ring-[var(--primary-emerald-glow)]",
].join(" ");

const DATE_TRIGGER_CLASS = [
  "inline-flex h-8 min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-[8px] px-1.5 text-[12px] leading-none font-medium sm:flex-none",
  "transition-colors duration-150 motion-reduce:transition-none hover:bg-hover",
  FOCUS_RING,
].join(" ");

const HOUR_OPTIONS: GlideSelectOption[] = Array.from({ length: 24 }, (_, hour) => {
  const value = String(hour).padStart(2, "0");
  return { value, label: value, textValue: value };
});

const MINUTE_OPTIONS: GlideSelectOption[] = Array.from({ length: 60 }, (_, minute) => {
  const value = String(minute).padStart(2, "0");
  return { value, label: value, textValue: value };
});

/**
 * Focuses the calendar's active day once the shared popover has placed and
 * shown the panel, so Arrow/Home/End/PageUp/PageDown/Enter work immediately
 * after the trigger is opened from the keyboard or pointer.
 */
const ActivityCalendarPanel = ({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const focusActiveDay = () => {
      const panel = panelRef.current;
      if (!panel) return;
      const activeDay =
        panel.querySelector<HTMLButtonElement>('button[data-day][tabindex="0"]') ??
        panel.querySelector<HTMLButtonElement>("button[data-day]:not([disabled])");
      activeDay?.focus({ preventScroll: true });
    };

    focusActiveDay();
    if (typeof window.requestAnimationFrame !== "function") return undefined;
    const frame = window.requestAnimationFrame(focusActiveDay);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div ref={panelRef} className={className}>
      {children}
    </div>
  );
};

const ClearIcon = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M6 6 18 18M18 6 6 18" />
  </svg>
);

/**
 * Activity date + time filter built on the shared Operix calendar family.
 *
 * - date selection uses `CalendarPopover` + `SmoothCalendar` (the same
 *   SmoothUI-derived calendar as the Dashboard snapshot and KPI month picker);
 * - time is a compact 24-hour `HH:mm` pair of Glide Selects with minute
 *   precision (no native browser date/time popup);
 * - values are unambiguous local `YYYY-MM-DDTHH:mm` strings and are only
 *   written to the draft filter state. Apply/Reset remain owned by the form.
 */
export const ActivityDateTimeFilter = ({ label, value, onChange }: ActivityDateTimeFilterProps) => {
  const parts = parseActivityLocalDateTimeParts(value);
  const selectedDate = parseActivityLocalDateTime(value);
  const dateLabel = parts ? formatActivityFilterDate(value) : "";
  const hasValue = Boolean(parts);
  const hour = parts ? String(parts.hour).padStart(2, "0") : "";
  const minute = parts ? String(parts.minute).padStart(2, "0") : "";
  const dateKey = selectedDate ? formatActivityLocalDateKey(selectedDate) : null;

  const handleDateSelect = (date: Date | undefined, close: () => void) => {
    if (!date) return;
    const nextDateKey = formatActivityLocalDateKey(date);
    const next = composeActivityLocalDateTime(nextDateKey, parts?.hour ?? 0, parts?.minute ?? 0);
    if (next) onChange(next);
    close();
  };

  const handleHourChange = (nextHour: string) => {
    if (!dateKey || !parts) return;
    const next = composeActivityLocalDateTime(dateKey, Number(nextHour), parts.minute);
    if (next) onChange(next);
  };

  const handleMinuteChange = (nextMinute: string) => {
    if (!dateKey || !parts) return;
    const next = composeActivityLocalDateTime(dateKey, parts.hour, Number(nextMinute));
    if (next) onChange(next);
  };

  const clearValue = () => onChange("");

  return (
    <div
      data-activity-datetime-filter={label.toLowerCase()}
      data-activity-datetime-value={value}
      className="w-full min-w-0 sm:w-auto"
    >
      <div
        className={cn(DATE_TIME_CONTROL_CLASS, hasValue ? FILTER_CONTROL_ACTIVE_CLASS : undefined)}
      >
        <span className="shrink-0 text-[10px] font-semibold tracking-[0.04em] text-ink-muted uppercase">
          {label}
        </span>

        <CalendarPopover
          label={`${label} date calendar`}
          triggerLabel={`${label} date: ${dateLabel || ACTIVITY_STRINGS.filters.anyDate}`}
          align="start"
          keepTriggerVisible
          triggerClassName={DATE_TRIGGER_CLASS}
          triggerContent={
            <>
              <CalendarIcon size={14} className="shrink-0 text-ink-muted" />
              <span
                data-activity-datetime-date-label=""
                className={cn(
                  "inline-block w-[68px] shrink-0 truncate tabular-nums",
                  hasValue ? "text-ink" : "text-ink-muted",
                )}
              >
                {dateLabel || ACTIVITY_STRINGS.filters.anyDate}
              </span>
              <ChevronDownIcon size={12} className="shrink-0 text-ink-muted" />
            </>
          }
        >
          {({ close }) => (
            <ActivityCalendarPanel className={cn(calendarPanel, "w-[19rem] max-w-full p-3")}>
              <div className="mb-3 flex items-start gap-2">
                <span aria-hidden="true" className="mt-0.5 shrink-0 text-brand">
                  <CalendarIcon size={16} />
                </span>
                <div className="min-w-0">
                  <p className="m-0 text-sm font-semibold text-ink">{label} date</p>
                  <p className="m-0 text-xs leading-snug text-pretty text-ink-secondary">
                    {hasValue
                      ? formatActivityFilterDateTime(value)
                      : ACTIVITY_STRINGS.filters.noDateSelected}
                  </p>
                </div>
              </div>
              <SmoothCalendar
                mode="single"
                required
                autoFocus
                selected={selectedDate ?? undefined}
                defaultMonth={selectedDate ?? undefined}
                onSelect={(date) => handleDateSelect(date, close)}
              />
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line-subtle pt-2.5">
                <p className="m-0 max-w-[24ch] text-[10.5px] leading-snug text-pretty text-ink-muted">
                  {ACTIVITY_STRINGS.filters.calendarHint}
                </p>
                {hasValue ? (
                  <button
                    type="button"
                    onClick={() => {
                      clearValue();
                      close();
                    }}
                    className={cn(
                      "inline-flex h-7 shrink-0 cursor-pointer items-center rounded-[8px] border border-line px-2 text-[11px] font-semibold text-ink-secondary transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
                      FOCUS_RING,
                    )}
                  >
                    {ACTIVITY_STRINGS.filters.clear}
                  </button>
                ) : null}
              </div>
            </ActivityCalendarPanel>
          )}
        </CalendarPopover>

        <div
          role="group"
          aria-label={`${label} ${ACTIVITY_STRINGS.filters.timeGroupLabel}`}
          className="flex min-w-0 shrink-0 items-center gap-0.5"
        >
          <ClockIcon size={13} className="shrink-0 text-ink-muted" />
          <GlideSelect
            options={HOUR_OPTIONS}
            value={hour}
            disabled={!hasValue}
            onChange={handleHourChange}
            ariaLabel={`${label} ${ACTIVITY_STRINGS.filters.hourLabel}`}
            size="xs"
            placeholder="--"
            menuWidth={72}
            maxMenuHeight={224}
            className="shrink-0"
          />
          <span
            aria-hidden="true"
            className="text-[11px] leading-none font-semibold text-ink-muted"
          >
            :
          </span>
          <GlideSelect
            options={MINUTE_OPTIONS}
            value={minute}
            disabled={!hasValue}
            onChange={handleMinuteChange}
            ariaLabel={`${label} ${ACTIVITY_STRINGS.filters.minuteLabel}`}
            size="xs"
            placeholder="--"
            menuWidth={72}
            maxMenuHeight={224}
            className="shrink-0"
          />
        </div>

        <button
          type="button"
          aria-label={`${ACTIVITY_STRINGS.filters.clear} ${label}`}
          title={`${ACTIVITY_STRINGS.filters.clear} ${label}`}
          disabled={!hasValue}
          onClick={clearValue}
          className={cn(
            "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-ink-muted transition-colors motion-reduce:transition-none hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-35",
            FOCUS_RING,
          )}
        >
          <ClearIcon />
        </button>
      </div>
    </div>
  );
};
