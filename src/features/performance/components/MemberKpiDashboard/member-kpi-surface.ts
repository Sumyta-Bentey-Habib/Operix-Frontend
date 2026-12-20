/**
 * UI-KPI-M1 - shared surfaces for the Member KPI workspace.
 *
 * Every class here is a Tailwind utility used directly in TSX; the page adds no
 * stylesheet, no `@apply` and no CSS-in-JS. The values mirror the approved
 * `design/user_kpi_page.png`: 14px panels, 12px gaps, a 28px icon well in panel
 * headers and a 124px identity/KPI band.
 */

/** One bordered panel. Same treatment as the Teams directory for consistency. */
export const memberKpiPanel =
  "min-w-0 rounded-[14px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";

/** Quiet brand-tinted icon well used in every panel header. */
export const memberKpiWell =
  "grid size-7 shrink-0 place-items-center rounded-[8px] border border-brand/25 bg-brand-soft text-brand";

/** Row-level icon well (KPI overview metrics). */
export const memberKpiRowWell =
  "grid size-[34px] shrink-0 place-items-center rounded-[10px] border border-brand/20 bg-brand-soft text-brand";

/** Slightly larger well used by the summary band's four stat cells. */
export const memberKpiBandWell =
  "grid size-10 shrink-0 place-items-center rounded-[11px] border border-brand/25 bg-brand-soft text-brand";

/** Shared pill/segmented button surface. */
export const memberKpiControl =
  "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full border border-line bg-field px-3 text-xs font-semibold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Small neutral chip (badges under the member name). */
export const memberKpiChip =
  "inline-flex items-center gap-1.5 rounded-full border border-line bg-field px-2.5 py-1 text-[11px] font-semibold text-ink-secondary";

/** Panel body inset that keeps every panel on the same baseline grid. */
export const memberKpiBody = "px-4 pt-3 pb-4";

/** Section heading inside a panel. */
export const memberKpiPanelTitle = "text-[0.95rem] leading-tight font-bold text-ink";

/** Section subheading inside a panel. */
export const memberKpiPanelNote = "mt-0.5 text-[11px] leading-snug text-ink-secondary";

/** The "unavailable / no data" line used inside panels and stat cells. */
export const memberKpiMuted = "text-[11px] leading-snug text-ink-muted";
