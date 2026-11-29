import type { TaskStatus } from "@/features/tasks/types/task.types";
import { formatDashboardStatusLabel } from "../../utils/dashboard-format";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { StatusPieChart } from "../KpiGrid/KpiGrid";
import type { PieSliceData } from "../KpiGrid/KpiGrid";
import { TASK_STATUSES, STATUS_COLOR_MAP, DEFAULT_FALLBACK_COLOR } from "./breakdown-cards.helpers";

/**
 * Task Status Distribution panel (UI-D05-C1c, data contract corrected in D05-B).
 *
 * `counts` is `null` when no complete distribution exists for the viewer's
 * scope. That is a distinct state from "the population is empty" (nine zeroes),
 * so it renders an explicit notice rather than an empty ring: an empty ring
 * would claim a measured zero, which is exactly the inference this batch
 * removes. The panel shell, heading, colour mapping and the nine-row legend are
 * unchanged.
 */
export const TaskStatusBreakdown = ({ counts }: { counts: Record<TaskStatus, number> | null }) => {
  const pieItems: PieSliceData[] = counts
    ? TASK_STATUSES.map((status) => ({
        key: status,
        label: formatDashboardStatusLabel(status),
        count: counts[status] ?? 0,
        color: STATUS_COLOR_MAP[status] ?? DEFAULT_FALLBACK_COLOR,
      }))
    : [];

  return (
    <StatusPieChart
      items={pieItems}
      title={DASHBOARD_STRINGS.charts.taskStatusDistribution}
      subtitle={DASHBOARD_STRINGS.charts.taskStatusSubtitle}
      unavailable={counts === null}
    />
  );
};
