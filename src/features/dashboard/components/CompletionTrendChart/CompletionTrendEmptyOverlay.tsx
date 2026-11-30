import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { TrendBarChartIcon } from "@/components/icons";

/**
 * All-zero state (UI-D05-C3-B5 refinement).
 *
 * The window is real (the backend returned every bucket) but every bucket is a
 * measured zero. The message is centred over an empty grid; the screen-reader
 * summary states the same fact in words, so this overlay carries no semantics of
 * its own and cannot be reached twice.
 *
 * Nothing here invents a trend: no stub bar, no growth arrow, no placeholder
 * percentage. The badge keeps the panel's brand accent so the empty card still
 * looks deliberate rather than broken.
 */
export const CompletionTrendEmptyOverlay = () => (
  <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 px-3 text-center">
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-subtle px-3 py-1.5 text-[0.78rem] font-bold text-ink">
      <span aria-hidden="true" className="text-brand">
        <TrendBarChartIcon />
      </span>
      <span>{DASHBOARD_STRINGS.charts.noCompletionsPeriod}</span>
    </span>
    <p className="m-0 max-w-[46ch] text-[0.74rem] leading-[1.5] text-ink-muted">
      {DASHBOARD_STRINGS.charts.trendEmptyNotice}
    </p>
  </div>
);

// Backward-compatible alias
export { CompletionTrendEmptyOverlay as TrendEmptyOverlay };
