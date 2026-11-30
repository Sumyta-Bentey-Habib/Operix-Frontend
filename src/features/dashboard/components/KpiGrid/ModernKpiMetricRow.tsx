import type { ModernKpiMetricItem } from "./KpiGrid.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { isDashboardUnavailable } from "../../utils/dashboard-format";

export interface ModernKpiMetricRowProps {
  metric: ModernKpiMetricItem;
}

/**
 * One supporting metric row (UI-D05-C2, refined in UI-D05-C3-B4).
 *
 * Styling is Tailwind CSS v4 utilities; the row is a list item of the card's
 * `ul`. The dot colour is data-driven (`metric.color`), so it stays an inline
 * value rather than a utility class: those colours encode status (completed,
 * overdue, revision required, ...) and B4 must not repaint them for branding.
 *
 * B4 tightens the rhythm only: the label and value grow by a hair, the row keeps
 * a single shared baseline, and the hover tint is a rounded inset so the rows
 * read as aligned bands rather than free-floating text.
 */
export const ModernKpiMetricRow = ({ metric }: ModernKpiMetricRowProps) => {
  const color = metric.color ?? "var(--primary-emerald)";
  const unavailable = isDashboardUnavailable(metric.value);

  return (
    <li
      data-kpi-row=""
      className="flex items-center justify-between gap-2 rounded-md px-1.5 py-[3px] transition-colors duration-150 hover:bg-hover motion-reduce:transition-none"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          className="size-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
        <span
          data-kpi-row-label=""
          className="truncate text-[0.77rem] leading-[1.4] font-semibold text-ink-secondary"
          title={metric.label}
        >
          {metric.label}
        </span>
      </div>
      {unavailable ? (
        <strong
          className="shrink-0 text-[0.82rem] font-bold text-ink-secondary tabular-nums"
          title={DASHBOARD_STRINGS.unavailable.explanation}
        >
          <span aria-hidden="true">{DASHBOARD_STRINGS.unavailable.value}</span>
          <span className="sr-only">{DASHBOARD_STRINGS.unavailable.explanation}</span>
        </strong>
      ) : (
        <strong className="shrink-0 text-[0.82rem] font-extrabold text-ink tabular-nums">
          {metric.value}
        </strong>
      )}
    </li>
  );
};
