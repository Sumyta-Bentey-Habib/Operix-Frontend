"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { DayPicker, getDefaultClassNames, type DayButton } from "react-day-picker";
import { ChevronLeftIcon } from "@/components/icons/ChevronLeftIcon";
import { ChevronRightIcon } from "@/components/icons/ChevronRightIcon";
import { calendarNavButton, cn } from "./calendar-surface";

export type SmoothCalendarProps = ComponentProps<typeof DayPicker>;

/**
 * UI-CAL-S1 - the shared day grid.
 *
 * This is the SmoothUI Calendar structure (react-day-picker + a full class map)
 * re-skinned with Operix utilities: charcoal surfaces, `text-ink` hierarchy and
 * the restrained brand red for the selected day instead of the browser or the
 * library default. Keyboard navigation (arrows, Home/End, PageUp/PageDown,
 * Enter/Space) and the accessible grid come from react-day-picker itself.
 */
function CalendarDayButton({
  className,
  day,
  modifiers,
  children,
  ...props
}: ComponentProps<typeof DayButton>) {
  const ref = useRef<HTMLButtonElement>(null);
  const selected = Boolean(modifiers.selected);

  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <button
      {...props}
      ref={ref}
      type="button"
      data-day={`${day.date.getFullYear()}-${String(day.date.getMonth() + 1).padStart(2, "0")}-${String(day.date.getDate()).padStart(2, "0")}`}
      className={cn(
        "relative mx-auto flex size-8 items-center justify-center rounded-md text-[0.8rem] leading-none font-medium",
        "transition-colors duration-100 motion-reduce:transition-none",
        "hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand",
        modifiers.outside ? "text-ink-muted/55" : "text-ink",
        modifiers.disabled ? "pointer-events-none opacity-35" : "",
        modifiers.today && !selected ? "ring-1 ring-brand/55 ring-inset" : "",
        selected ? "bg-brand font-semibold text-white hover:bg-brand-hover" : "",
        className,
      )}
    >
      {children}
      {modifiers.snapshot && !selected ? (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-0.5 mx-auto size-1 rounded-full bg-brand"
        />
      ) : null}
    </button>
  );
}

function CalendarChevron({
  orientation,
  className,
}: {
  orientation?: "up" | "down" | "left" | "right";
  className?: string;
}) {
  return orientation === "left" ? (
    <ChevronLeftIcon size={16} className={className} />
  ) : (
    <ChevronRightIcon size={16} className={className} />
  );
}

export function SmoothCalendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: SmoothCalendarProps) {
  const fallback = getDefaultClassNames();

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      weekStartsOn={1}
      className={cn("w-[17.5rem] max-w-full select-none", className)}
      classNames={{
        root: cn("w-full", fallback.root),
        months: cn("relative flex flex-col", fallback.months),
        month: cn("flex w-full flex-col gap-2", fallback.month),
        month_caption: cn("flex h-8 items-center justify-center px-10", fallback.month_caption),
        caption_label: cn("text-sm font-semibold text-ink", fallback.caption_label),
        nav: cn("absolute inset-x-0 top-0 flex items-center justify-between", fallback.nav),
        button_previous: cn(calendarNavButton, fallback.button_previous),
        button_next: cn(calendarNavButton, fallback.button_next),
        month_grid: cn("w-full table-fixed border-collapse", fallback.month_grid),
        weekdays: cn("", fallback.weekdays),
        weekday: cn(
          "pb-1 text-[0.68rem] font-medium tracking-wide text-ink-muted",
          fallback.weekday,
        ),
        weeks: cn("", fallback.weeks),
        week: cn("", fallback.week),
        day: cn("p-0 align-middle text-center", fallback.day),
        day_button: cn("", fallback.day_button),
        outside: cn("", fallback.outside),
        disabled: cn("", fallback.disabled),
        hidden: cn("invisible", fallback.hidden),
        selected: cn("", fallback.selected),
        today: cn("", fallback.today),
        range_start: cn("", fallback.range_start),
        range_middle: cn("", fallback.range_middle),
        range_end: cn("", fallback.range_end),
        chevron: cn("text-ink-secondary", fallback.chevron),
        ...classNames,
      }}
      components={{ Chevron: CalendarChevron, DayButton: CalendarDayButton }}
      data-slot="calendar"
      {...props}
    />
  );
}
