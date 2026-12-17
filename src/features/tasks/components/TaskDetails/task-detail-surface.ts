/**
 * UI-TASK-DETAIL-F1 - shared Tailwind surfaces for the Single Task Detail
 * workspace.
 *
 * Every class here is a Tailwind utility used directly in TSX; the workspace
 * adds no stylesheet, no `@apply` and no CSS-in-JS. Values mirror the approved
 * `design/Task_Details.png` reference and the existing Team Detail panels:
 * 14px panels, 14px gaps, a 28px icon well in panel headers.
 */

import type { TaskDetailTone } from "./task-detail-view";

/** One bordered panel. Same treatment as the Team Detail panels. */
export const taskDetailPanel =
  "min-w-0 rounded-[14px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";

/** Quiet brand-tinted icon well used in panel headers. */
export const taskDetailWell =
  "grid size-7 shrink-0 place-items-center rounded-[8px] border border-brand/25 bg-brand-soft text-brand";

/** Panel heading. */
export const taskDetailPanelTitle = "m-0 text-[0.95rem] leading-tight font-bold text-ink";

/** Uppercase field label used inside panels and metadata lists. */
export const taskDetailFieldLabel =
  "m-0 text-[10.5px] leading-snug font-semibold tracking-[0.07em] uppercase text-ink-muted";

/** Quiet explanatory line. */
export const taskDetailMuted = "m-0 text-[11.5px] leading-snug text-ink-secondary";

/** Secondary action control (Back to Tasks, modal cancel). */
export const taskDetailControl =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-line bg-field px-3 text-[12.5px] font-semibold text-ink transition-colors hover:border-line-strong hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Compact secondary action control. */
export const taskDetailCompactControl =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-[8px] border border-line bg-field px-2.5 text-[11.5px] font-semibold text-ink transition-colors hover:border-line-strong hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Primary action control matching the reference header buttons. */
export const taskDetailPrimaryControl =
  "inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-brand/70 bg-linear-to-b from-brand to-brand-hover px-3.5 text-[12.5px] font-semibold text-ink-onbrand shadow-[0_4px_14px_var(--primary-emerald-glow)] transition-colors hover:from-brand-hover hover:to-brand-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Destructive inline control. */
export const taskDetailDangerControl =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-[8px] border border-critical/60 bg-transparent px-2.5 text-[11.5px] font-semibold text-critical transition-colors hover:bg-critical/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

/** Inline retry control used by panel error states. */
export const taskDetailRetry =
  "inline-flex h-7 items-center rounded-full border border-line bg-field px-2.5 text-[11px] font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

/** Form input surface used inside existing Task dialogs. */
export const taskDetailInput =
  "w-full rounded-[9px] border border-line bg-field px-3 py-2.5 text-[13px] font-normal text-ink placeholder:text-ink-muted focus-visible:border-brand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

/** Form field wrapper. */
export const taskDetailField = "flex flex-col gap-1.5 text-[12.5px] font-semibold text-ink";

/** xl modal action row. */
export const taskDetailDialogActions = "flex items-center justify-end gap-2.5";

/** xl modal error message. */
export const taskDetailErrorText = "m-0 text-[11.5px] leading-snug font-semibold text-critical";

/** Status / priority / metadata pill tones. */
export const taskDetailToneChip: Record<TaskDetailTone, string> = {
  neutral: "border-line bg-field text-ink-secondary",
  info: "border-[color-mix(in_srgb,var(--info)_35%,transparent)] bg-[color-mix(in_srgb,var(--info)_14%,transparent)] text-[var(--info)]",
  caution: "border-caution/35 bg-caution/10 text-caution",
  positive: "border-positive/35 bg-positive/10 text-positive",
  critical: "border-critical/35 bg-critical/10 text-critical",
  brand: "border-brand/35 bg-brand-soft text-brand",
};

/** Icon well tones. */
export const taskDetailToneWell: Record<TaskDetailTone, string> = {
  neutral: "border-line bg-field text-ink-secondary",
  info: "border-[color-mix(in_srgb,var(--info)_35%,transparent)] bg-[color-mix(in_srgb,var(--info)_14%,transparent)] text-[var(--info)]",
  caution: "border-caution/35 bg-caution/10 text-caution",
  positive: "border-positive/35 bg-positive/10 text-positive",
  critical: "border-critical/35 bg-critical/10 text-critical",
  brand: "border-brand/35 bg-brand-soft text-brand",
};
