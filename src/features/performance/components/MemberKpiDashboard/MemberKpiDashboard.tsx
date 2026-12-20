"use client";

import { useCallback, useState } from "react";
import { apiDownload } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useActivities } from "@/features/activities/hooks/use-activities";
import { useDashboardTrends } from "@/features/dashboard/hooks/use-dashboard-trends";
import { DASHBOARD_TREND_DAYS } from "@/features/dashboard/types/dashboard.types";
import { triggerBrowserDownload } from "@/features/files/utils/browser-download";
import { useMemberPerformance } from "../../hooks/use-member-performance";
import { formatPerformanceWindow } from "../../utils/performance-format";
import { ActiveWorkloadPanel } from "./ActiveWorkloadPanel";
import { KpiOverviewPanel } from "./KpiOverviewPanel";
import { MemberKpiHeader } from "./MemberKpiHeader";
import { MemberKpiIdentityBand } from "./MemberKpiIdentityBand";
import { PerformanceTrendPanel } from "./PerformanceTrendPanel";
import { RecentActivityPanel } from "./RecentActivityPanel";
import { TaskStatusDistributionPanel } from "./TaskStatusDistributionPanel";
import {
  buildKpiOverviewRows,
  buildMemberStatCards,
  type MemberStatCard,
} from "./member-kpi-metrics";

const DEFAULT_DAYS = 30;

/**
 * Placeholder band used while the member snapshot is loading or unavailable.
 *
 * The card structure stays on screen in every state, but no value is guessed:
 * every figure is an absence marker, not a zero.
 */
const placeholderCards = (windowLabel: string): MemberStatCard[] => [
  {
    key: "achievement",
    label: "KPI Achievement",
    value: "—",
    glyph: "target",
    tone: "brand",
    chip: windowLabel,
    description: "KPI achievement is not available yet.",
  },
  {
    key: "completed",
    label: "Tasks Completed",
    value: "—",
    glyph: "tasks",
    tone: "positive",
    description: "Completed task count is not available yet.",
  },
  {
    key: "onTime",
    label: "On-Time Rate",
    value: "—",
    glyph: "clock",
    tone: "positive",
    description: "On-time rate is not available yet.",
  },
  {
    key: "overdue",
    label: "Overdue Tasks",
    value: "—",
    glyph: "alert",
    tone: "neutral",
    description: "Overdue task count is not available yet.",
  },
];

export const MemberKpiDashboard = ({ memberId }: { memberId: string }) => {
  const { viewer } = useAuth();
  const performance = useMemberPerformance(memberId);
  const trend = useDashboardTrends(DEFAULT_DAYS);
  const activity = useActivities(viewer, 1, 4);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);

  const data = performance.data;
  const state: "loading" | "ready" | "error" = performance.loading
    ? "loading"
    : performance.error || !data
      ? "error"
      : "ready";

  const windowLabel = data
    ? formatPerformanceWindow(data.metricContext.performanceWindow)
    : "All Time";
  const cards =
    data && state === "ready"
      ? buildMemberStatCards(data.performance, data.workload, windowLabel)
      : placeholderCards(windowLabel);

  const overviewRows =
    data && state === "ready" ? buildKpiOverviewRows(data.performance, data.workload) : [];

  const exportReport = useCallback(async () => {
    setExporting(true);
    setExportError(false);
    try {
      const result = await apiDownload("/exports/dashboard/trends", {
        query: { format: "xlsx", days: trend.days },
      });
      triggerBrowserDownload({
        ...result,
        fallbackFilename: `operix-my-kpi-${trend.days}d.xlsx`,
      });
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }, [trend.days]);

  return (
    <div className="@container flex w-full min-w-0 flex-col gap-3" data-kpi-content="">
      <MemberKpiHeader
        days={trend.days}
        onDaysChange={(days) => {
          if (DASHBOARD_TREND_DAYS.includes(days)) trend.setDays(days);
        }}
        onExport={() => void exportReport()}
        exporting={exporting}
        exportError={exportError}
      />

      <MemberKpiIdentityBand
        member={data?.member ?? null}
        status={data?.member.status ?? null}
        cards={cards}
        state={state}
        onRetry={() => void performance.refresh()}
      />

      <div
        className="grid min-w-0 grid-cols-1 gap-3 @min-[62rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]"
        data-kpi-row="primary"
      >
        <KpiOverviewPanel
          rows={overviewRows}
          loading={state === "loading"}
          error={state === "error"}
          onRetry={() => void performance.refresh()}
        />
        <PerformanceTrendPanel
          points={trend.trends?.completionTrend ?? []}
          days={trend.days}
          onDaysChange={trend.setDays}
          loading={trend.loading}
          error={Boolean(trend.error)}
          onRetry={() => void trend.refresh()}
        />
      </div>

      <div
        className="grid min-w-0 grid-cols-1 gap-3 @min-[40rem]:grid-cols-2 @min-[68rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.13fr)_minmax(0,1fr)]"
        data-kpi-row="lower"
      >
        <TaskStatusDistributionPanel
          counts={data?.workload.statusCounts ?? null}
          loading={state === "loading"}
          error={state === "error"}
        />
        <ActiveWorkloadPanel
          counts={data?.workload.activePriorityCounts ?? null}
          activeTasks={data?.workload.activeTasks ?? 0}
          loading={state === "loading"}
          error={state === "error"}
        />
        <div className="flex min-w-0 @min-[40rem]:col-span-2 @min-[68rem]:col-span-1">
          <RecentActivityPanel
            activities={activity.activities}
            loading={activity.loading}
            error={Boolean(activity.error)}
            asOf={data?.metricContext.asOf ?? null}
          />
        </div>
      </div>
    </div>
  );
};
