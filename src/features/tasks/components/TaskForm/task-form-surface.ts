/**
 * UI-TASK-CREATE-C2 - shared Tailwind surfaces for the Create Task workspace.
 *
 * Every value below is a plain utility class used directly in TSX: the page adds
 * no stylesheet, no `@apply` and no CSS-in-JS. The proportions mirror
 * `design/create-new-task.png` (16px cards, numbered section headers separated by
 * a hairline rule, 36-40px controls) while staying compact enough that the
 * ordinary form fits a single desktop viewport without scrolling.
 *
 * C2 reduced the vertical rhythm rather than hiding content: padding, card
 * gaps, control heights and helper typography shrank; every field is still
 * rendered, reachable and keyboard operable.
 */

/** One bordered workspace card. A column so a growing card can stretch its body. */
export const taskCard =
  "flex min-w-0 flex-col rounded-[16px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";

/** Numbered card header band, separated by the same hairline as the reference. */
export const taskCardHeader = "flex items-center gap-2.5 border-b border-line px-4 py-1.5";

/** Card body inset. Grows only when the card is stretched; otherwise it is content-sized. */
export const taskCardBody = "flex min-w-0 flex-1 flex-col gap-2.5 px-4 py-2";

/** Brand-tinted icon well used in every section header. */
export const taskIconWell =
  "grid size-7 shrink-0 place-items-center rounded-[8px] border border-brand/25 bg-brand-soft text-brand";

/** Panel heading. */
export const taskCardTitle = "text-[14px] leading-tight font-bold text-ink";

/** Panel subheading. */
export const taskCardNote = "mt-0.5 text-[11px] leading-snug text-ink-secondary";

/** Field stack: label + control + helper on a single 4px rhythm. */
export const taskField = "flex min-w-0 flex-col gap-1";

/** Field label. */
export const taskLabel =
  "flex min-w-0 items-center gap-1 text-[12px] leading-none font-semibold text-ink";

/** Required marker. */
export const taskRequired = "text-brand";

/** Quiet inline note appended to a label (never a second stacked line). */
export const taskLabelNote = "truncate text-[11px] font-medium text-ink-muted";

/** Quiet helper line under a control. */
export const taskHelper = "text-[11px] leading-snug text-ink-muted";

/** Right-aligned character counter. */
export const taskCounter = "text-[10.5px] leading-none font-medium tabular-nums text-ink-muted";

/** Single-line text input. */
export const taskInput =
  "h-9 w-full rounded-[9px] border border-line bg-field px-3 text-[12.5px] text-ink outline-none transition placeholder:text-ink-muted focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60";

/** Multi-line text area. Resizable, so long copy always has an expansion path. */
export const taskTextarea =
  "w-full resize-y rounded-[9px] border border-line bg-field px-3 py-2 text-[12.5px] leading-snug text-ink outline-none transition placeholder:text-ink-muted focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60";

/** Native select, with the chevron drawn by the caller. */
export const taskSelect =
  "h-9 w-full appearance-none rounded-[9px] border border-line bg-field pr-8 pl-3 text-[12.5px] font-medium text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60";

/** Segmented control track. */
export const taskSegmented = "flex w-full rounded-[9px] border border-line bg-field p-0.5";

/** One segment. */
export const taskSegment =
  "flex h-7 flex-1 items-center justify-center gap-1.5 rounded-[7px] px-2 text-[11.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Selected segment. */
export const taskSegmentActive = "bg-brand-soft text-ink ring-1 ring-brand";

/** Unselected segment. */
export const taskSegmentIdle = "text-ink-secondary hover:bg-hover hover:text-ink";

/** Read-only fact row used where an option is fixed by role. */
export const taskFixedValue =
  "flex min-h-9 items-center gap-1.5 rounded-[9px] border border-dashed border-line bg-field/60 px-3 py-1.5 text-[11.5px] leading-snug font-semibold text-ink-secondary";

/** Read-only summary row inside the preview panel. */
export const taskSummaryRow =
  "flex items-center justify-between gap-3 border-b border-line-subtle py-[3px] last:border-0";

/** Muted value used when a summary field is still empty. */
export const taskSummaryEmpty = "text-[11.5px] font-medium text-ink-muted";

/** Quiet informational strip (replaces stacked callout blocks). */
export const taskCallout =
  "rounded-[8px] border border-line bg-field/60 px-2.5 py-1.5 text-[10.5px] leading-snug text-ink-secondary";
