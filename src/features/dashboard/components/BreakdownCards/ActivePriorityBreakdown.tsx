import type { TaskPriority } from "@/features/tasks/types/task.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { formatDashboardStatusLabel } from "../../utils/dashboard-format";
import { BreakdownPanel } from "./BreakdownPanel";
import { BreakdownProgressRow } from "./BreakdownProgressRow";
import {
  TASK_PRIORITIES,
  PRIORITY_COLOR_MAP,
  DEFAULT_FALLBACK_COLOR,
  calculateTotal,
  calculateCountAndPercentage,
} from "./breakdown-cards.helpers";

const PriorityHeaderIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 20V10" />
    <path d="M18 20V4" />
    <path d="M6 20v-4" />
  </svg>
);

/**
 * Active Tasks by Priority (UI-D05-VP5-D2).
 *
 * Presentation only. The four priorities, their order, the counts and the total come
 * unchanged from `breakdown-cards.helpers`; `counts` is still whatever the caller
 * resolved through `extractActivePriorityCounts`. No priority is added, dropped,
 * reclassified or recomputed here.
 */
export const ActivePriorityBreakdown = ({
  counts,
  loading = false,
}: {
  /** `null` when no complete figure exists for the viewer. */
  counts: Record<TaskPriority, number> | null;
  loading?: boolean;
}) => {
  const total = counts ? calculateTotal(TASK_PRIORITIES, counts) : 0;

  return (
    <BreakdownPanel
      id="priority"
      title={DASHBOARD_STRINGS.charts.activeTasksByPriority}
      subtitle={
        counts
          ? DASHBOARD_STRINGS.charts.activePrioritySubtitle
          : loading
            ? DASHBOARD_STRINGS.charts.priorityLoading
            : DASHBOARD_STRINGS.charts.priorityUnavailable
      }
      icon={<PriorityHeaderIcon />}
      columns={DASHBOARD_STRINGS.charts.priorityColumns}
    >
      {TASK_PRIORITIES.map((priority) => {
        const { count, pct } = calculateCountAndPercentage(counts?.[priority], total);
        const color = PRIORITY_COLOR_MAP[priority] ?? DEFAULT_FALLBACK_COLOR;

        return (
          <BreakdownProgressRow
            key={priority}
            label={formatDashboardStatusLabel(priority)}
            count={counts ? count : null}
            pct={pct}
            color={color}
          />
        );
      })}
    </BreakdownPanel>
  );
};
