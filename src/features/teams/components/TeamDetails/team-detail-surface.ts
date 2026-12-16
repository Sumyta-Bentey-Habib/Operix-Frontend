/**
 * UI-TEAM-DETAIL-F1 - shared Tailwind surfaces for the Single Team Detail
 * workspace.
 *
 * Every class here is a Tailwind utility used directly in TSX; the workspace
 * adds no stylesheet, no `@apply` and no CSS-in-JS. Values mirror the approved
 * `design/team-detail.png` reference and the existing Team KPI / Teams panels:
 * 14px panels, 12px gaps, a 28px icon well in panel headers.
 */

import type { TeamDetailTone } from "./team-detail-metrics";

/** One bordered panel. Same treatment as the Team KPI and Teams panels. */
export const teamDetailPanel =
  "min-w-0 rounded-[14px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";

/** Quiet brand-tinted icon well used in every panel header. */
export const teamDetailWell =
  "grid size-7 shrink-0 place-items-center rounded-[8px] border border-brand/25 bg-brand-soft text-brand";

/** Secondary action control (header actions, panel actions). */
export const teamDetailControl =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-line bg-field px-3 text-[12.5px] font-semibold text-ink transition-colors hover:border-line-strong hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Compact secondary action control (panel footers). */
export const teamDetailCompactControl =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-[9px] border border-line bg-field px-3 text-[12px] font-semibold text-ink transition-colors hover:border-line-strong hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Primary action control. */
export const teamDetailPrimaryControl =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-brand bg-brand px-3 text-[12.5px] font-semibold text-ink-onbrand transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Inline text action (panel edit / add member). */
export const teamDetailTextAction =
  "inline-flex items-center gap-1 rounded-[7px] text-[11.5px] font-semibold text-brand transition-colors hover:text-brand-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Section heading inside a panel. */
export const teamDetailPanelTitle = "m-0 text-[0.95rem] leading-tight font-bold text-ink";

/** Section subheading inside a panel. */
export const teamDetailPanelNote = "m-0 mt-0.5 text-[11px] leading-snug text-ink-secondary";

/** Muted explanatory line. */
export const teamDetailMuted = "m-0 text-[11px] leading-snug text-ink-muted";

/** Inline retry control used by panel error states. */
export const teamDetailRetry =
  "inline-flex h-7 items-center rounded-full border border-line bg-field px-2.5 text-[11px] font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

/** Icon well tone for summary cards and status glyphs. */
export const teamDetailToneWell: Record<TeamDetailTone, string> = {
  positive: "border-positive/30 bg-positive/10 text-positive",
  critical: "border-critical/30 bg-critical/10 text-critical",
  caution: "border-caution/30 bg-caution/10 text-caution",
  brand: "border-brand/30 bg-brand-soft text-brand",
  neutral: "border-line bg-field text-ink-secondary",
};

/** Card border tone for the four summary cards. */
export const teamDetailToneCard: Record<TeamDetailTone, string> = {
  positive: "border-positive/25",
  critical: "border-critical/25",
  caution: "border-caution/25",
  brand: "border-line",
  neutral: "border-line",
};

/** Text tone for status labels. */
export const teamDetailToneText: Record<TeamDetailTone, string> = {
  positive: "text-positive",
  critical: "text-critical",
  caution: "text-caution",
  brand: "text-brand",
  neutral: "text-ink-secondary",
};

/** Solid dot tone for status labels. */
export const teamDetailToneDot: Record<TeamDetailTone, string> = {
  positive: "bg-positive",
  critical: "bg-critical",
  caution: "bg-caution",
  brand: "bg-brand",
  neutral: "bg-ink-muted",
};

/** Pill chip tone for status badges. */
export const teamDetailToneChip: Record<TeamDetailTone, string> = {
  positive: "border-positive/30 bg-positive/10 text-positive",
  critical: "border-critical/30 bg-critical/10 text-critical",
  caution: "border-caution/30 bg-caution/10 text-caution",
  brand: "border-brand/30 bg-brand/10 text-brand",
  neutral: "border-line bg-field text-ink-secondary",
};
