/**
 * Shared Tailwind surfaces for the Admin review workspace (UI-ADMIN-P1).
 *
 * Tailwind utilities live in TSX only; no CSS Module is added or edited. These
 * tokens keep the metric cards, toolbar, review table and side panel on the same
 * border/radius/height language as the rest of the modernized directory pages.
 */
export const reviewPanel =
  "min-w-0 rounded-[12px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";

export const reviewControl =
  "inline-flex min-h-9 min-w-0 items-center justify-center gap-2 rounded-[9px] border border-line bg-field px-2.5 text-sm font-medium text-ink hover:bg-hover focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-brand";

export const reviewSelect =
  "min-w-0 flex-1 appearance-none bg-transparent text-sm text-ink outline-none";

export const reviewStatusChip: Record<string, string> = {
  PENDING: "border-caution/45 bg-caution/12 text-caution",
  APPROVING: "border-caution/45 bg-caution/12 text-caution",
  APPROVED: "border-positive/45 bg-positive/12 text-positive",
  REJECTED: "border-critical/45 bg-critical/12 text-critical",
};
