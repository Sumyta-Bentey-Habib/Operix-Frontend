/**
 * UI-CAL-S1 - shared surface tokens for the SmoothUI-derived calendar family.
 *
 * Tailwind CSS v4 utilities only: no CSS files, no CSS Modules and no `@apply`.
 * Both consumers (the Dashboard snapshot calendar and the KPI month picker)
 * read these constants so the popover, the navigation controls and the selected
 * state stay identical across the app.
 */

export const cn = (...values: Array<string | false | null | undefined>): string =>
  values.filter(Boolean).join(" ");

/** Popover surface: charcoal/elevated card with a restrained shadow. */
export const calendarPanel =
  "min-w-0 rounded-xl border border-line bg-elevated text-ink shadow-[0_20px_48px_-16px_rgba(0,0,0,0.55)]";

/** Month/year navigation control inside a calendar header. */
export const calendarNavButton = [
  "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md",
  "text-ink-secondary hover:bg-hover hover:text-ink",
  "transition-colors duration-150 motion-reduce:transition-none",
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
  "disabled:pointer-events-none disabled:opacity-35",
].join(" ");

/** Twelve-month grid cell. Selected state is applied by the component. */
export const monthGridButton = [
  "inline-flex min-h-9 w-full cursor-pointer items-center justify-center rounded-md",
  "text-sm font-medium",
  "transition-colors duration-150 motion-reduce:transition-none",
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
  "disabled:pointer-events-none disabled:opacity-35",
].join(" ");

/** Trigger shared by the panel control and the form control. */
export const calendarTrigger = [
  "inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-field",
  "text-ink transition-colors duration-150 motion-reduce:transition-none",
  "hover:border-line-strong hover:bg-hover",
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
  "disabled:pointer-events-none disabled:opacity-50",
].join(" ");
