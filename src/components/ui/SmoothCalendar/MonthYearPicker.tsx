"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CalendarIcon } from "@/components/icons/CalendarIcon";
import { ChevronDownIcon } from "@/components/icons/ChevronDownIcon";
import { ChevronLeftIcon } from "@/components/icons/ChevronLeftIcon";
import { ChevronRightIcon } from "@/components/icons/ChevronRightIcon";
import { CalendarPopover } from "./CalendarPopover";
import {
  calendarNavButton,
  calendarPanel,
  calendarTrigger,
  cn,
  monthGridButton,
} from "./calendar-surface";

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const PERIOD_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export interface YearMonth {
  year: number;
  /** Zero-based, matching `Date#getMonth`. */
  month: number;
}

/** `YYYY-MM` -> `{ year, month }`. Pure string math: no timezone conversion. */
export const parsePeriod = (period: string): YearMonth | null => {
  const match = PERIOD_PATTERN.exec(period);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) - 1 };
};

/** `{ year, month }` -> `YYYY-MM`, the backend's period format. */
export const toPeriod = ({ year, month }: YearMonth): string =>
  `${year}-${String(month + 1).padStart(2, "0")}`;

export const formatPeriodLabel = (period: string): string => {
  const parsed = parsePeriod(period);
  return parsed ? `${MONTHS_SHORT[parsed.month]} ${parsed.year}` : "";
};

const periodKey = (year: number, month: number) => year * 12 + month;

function clampYear(year: number, minYear: number, maxYear: number): number {
  return Math.min(Math.max(year, minYear), maxYear);
}

interface MonthGridProps {
  initialYear: number;
  selected: YearMonth;
  minPeriod: string;
  maxPeriod: string;
  onSelect: (period: string) => void;
  label: string;
}

function MonthGrid({
  initialYear,
  selected,
  minPeriod,
  maxPeriod,
  onSelect,
  label,
}: MonthGridProps) {
  const min = parsePeriod(minPeriod) ?? { year: initialYear, month: 0 };
  const max = parsePeriod(maxPeriod) ?? { year: initialYear, month: 11 };
  const [year, setYear] = useState(() => clampYear(initialYear, min.year, max.year));
  const cells = useRef<Array<HTMLButtonElement | null>>([]);
  const [focusIndex, setFocusIndex] = useState(() => {
    const preferred = selected.year === initialYear ? selected.month : 0;
    for (let index = preferred; index < 12; index += 1) {
      const period = periodKey(initialYear, index);
      if (period >= periodKey(min.year, min.month) && period <= periodKey(max.year, max.month)) {
        return index;
      }
    }
    return preferred;
  });
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();

  // Focus follows the grid: on open (selected month) and after a year change.
  useEffect(() => {
    cells.current[focusIndex]?.focus();
  }, [year, focusIndex]);

  const shiftYear = (delta: number) => {
    setYear((value) => clampYear(value + delta, min.year, max.year));
  };

  const moveFocus = (next: number) => {
    const clamped = Math.min(Math.max(next, 0), 11);
    setFocusIndex(clamped);
    cells.current[clamped]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        moveFocus((index + 1) % 12);
        break;
      case "ArrowLeft":
        event.preventDefault();
        moveFocus((index + 11) % 12);
        break;
      case "ArrowDown":
        event.preventDefault();
        moveFocus(index + 3);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveFocus(index - 3);
        break;
      case "Home":
        event.preventDefault();
        moveFocus(0);
        break;
      case "End":
        event.preventDefault();
        moveFocus(11);
        break;
      case "PageUp":
        event.preventDefault();
        shiftYear(-1);
        break;
      case "PageDown":
        event.preventDefault();
        shiftYear(1);
        break;
      default:
        break;
    }
  };

  const canGoPreviousYear = year > min.year;
  const canGoNextYear = year < max.year;

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous year"
          disabled={!canGoPreviousYear}
          onClick={() => shiftYear(-1)}
          className={calendarNavButton}
        >
          <ChevronLeftIcon size={16} />
        </button>
        <span aria-live="polite" className="text-sm font-semibold tabular-nums text-ink">
          {year}
        </span>
        <button
          type="button"
          aria-label="Next year"
          disabled={!canGoNextYear}
          onClick={() => shiftYear(1)}
          className={calendarNavButton}
        >
          <ChevronRightIcon size={16} />
        </button>
      </div>

      <div role="listbox" aria-label={`${label} month`} className="grid grid-cols-3 gap-1.5">
        {MONTHS_SHORT.map((short, index) => {
          const period = toPeriod({ year, month: index });
          const disabled =
            periodKey(year, index) < periodKey(min.year, min.month) ||
            periodKey(year, index) > periodKey(max.year, max.month);
          const isSelected = selected.year === year && selected.month === index;
          const isCurrent = currentYear === year && currentMonth === index;

          return (
            <button
              key={short}
              ref={(node) => {
                cells.current[index] = node;
              }}
              type="button"
              role="option"
              aria-selected={isSelected}
              aria-disabled={disabled || undefined}
              disabled={disabled}
              tabIndex={focusIndex === index ? 0 : -1}
              onClick={() => {
                if (!disabled) onSelect(period);
              }}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                monthGridButton,
                isSelected
                  ? "bg-brand font-semibold text-white hover:bg-brand-hover"
                  : "text-ink hover:bg-hover",
                isCurrent && !isSelected ? "ring-1 ring-brand/55 ring-inset" : "",
              )}
            >
              {MONTHS_LONG[index]}
              {isCurrent ? <span className="sr-only"> (current month)</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface MonthYearPickerProps {
  /** Current period in the backend's `YYYY-MM` format, or `""` when unset. */
  value: string;
  onChange: (period: string) => void;
  /** Accessible name, also shown in the panel. */
  label: string;
  minPeriod?: string;
  maxPeriod?: string;
  /** Optional hidden input name so the picker can back a native form. */
  name?: string;
  disabled?: boolean;
  align?: "start" | "end";
  triggerClassName?: string;
}

/**
 * UI-CAL-S1 - Operix month/year selector built on the shared calendar system.
 *
 * Selects a *month*, never a day, and keeps the backend's `YYYY-MM` contract by
 * formatting from plain integers. No `Date` parsing is involved, so a chosen
 * November is always sent as `2026-11` regardless of the viewer's timezone.
 */
export function MonthYearPicker({
  value,
  onChange,
  label,
  minPeriod = "2000-01",
  maxPeriod = "2099-12",
  name,
  disabled = false,
  align = "start",
  triggerClassName,
}: MonthYearPickerProps) {
  const selected = parsePeriod(value);
  const now = new Date();
  const initialYear = selected?.year ?? now.getFullYear();
  const labelText = selected ? formatPeriodLabel(value) : "Select month";

  return (
    <>
      <CalendarPopover
        label={`${label} calendar`}
        triggerLabel={`${label}: ${labelText}`}
        align={align}
        disabled={disabled}
        triggerClassName={cn(calendarTrigger, "min-h-7 px-2 text-xs", triggerClassName)}
        triggerContent={
          <>
            <CalendarIcon size={14} />
            <span className="tabular-nums">{labelText}</span>
            <ChevronDownIcon size={12} />
          </>
        }
      >
        {({ close }) => (
          <div className={cn(calendarPanel, "w-[16.5rem] p-3")}>
            <MonthGrid
              initialYear={initialYear}
              selected={selected ?? { year: initialYear, month: now.getMonth() }}
              minPeriod={minPeriod}
              maxPeriod={maxPeriod}
              label={label}
              onSelect={(period) => {
                onChange(period);
                close();
              }}
            />
          </div>
        )}
      </CalendarPopover>
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </>
  );
}
