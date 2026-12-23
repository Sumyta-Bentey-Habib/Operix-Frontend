"use client";

import { useCallback, useState } from "react";
import { apiDownload } from "@/lib/api";
import { useDashboardTrends } from "@/features/dashboard/hooks/use-dashboard-trends";
import { triggerBrowserDownload } from "@/features/files/utils/browser-download";
import { useKpiWorkspace } from "../../hooks/use-kpi-workspace";
import { useTeamMemberPerformance } from "../../hooks/use-team-member-performance";
import { useTeamPerformance } from "../../hooks/use-team-performance";
import { formatPerformanceWindow } from "../../utils/performance-format";
import {
  KpiOverviewPanel,
  PerformanceTrendPanel,
  TaskStatusDistributionPanel,
  buildKpiOverviewRows,
  buildMemberStatCards,
  type KpiStatCard,
} from "../KpiShared";
import { TeamKpiHeader } from "./TeamKpiHeader";
import { TeamKpiIdentityBand } from "./TeamKpiIdentityBand";
import { TeamMemberPerformancePanel } from "./TeamMemberPerformancePanel";
import { TeamObjectivesPanel } from "./TeamObjectivesPanel";
import { PeriodGoalTracker } from "../PeriodGoalTracker/PeriodGoalTracker";
import { buildTeamMemberRows } from "./team-kpi-metrics";

const DEFAULT_DAYS = 30;

/**
 * Placeholder band for the loading and failed states.
 *
 * The composition stays on screen, but nothing is guessed: every figure is an
 * absence marker rather than a fabricated zero.
 */
const placeholderCards = (windowLabel: string): KpiStatCard[] => [
  {
    key: "achievement",
    label: "KPI Achievement",
    value: "—",
    glyph: "target",
    tone: "brand",
    chip: windowLabel,
    description: "Team KPI achievement is not available yet.",
  },
  {
    key: "completed",
    label: "Tasks Completed",
    value: "—",
    glyph: "tasks",
    tone: "positive",
    description: "Team completed task count is not available yet.",
  },
  {
    key: "onTime",
    label: "On-Time Rate",
    value: "—",
    glyph: "clock",
    tone: "positive",
    description: "Team on-time rate is not available yet.",
  },
  {
    key: "overdue",
    label: "Overdue Tasks",
    value: "—",
    glyph: "alert",
    tone: "neutral",
    description: "Team overdue task count is not available yet.",
  },
];

/**
 * UI-KPI-T1 - Team KPI workspace.
 *
 * A Team-scoped composition built from four authorised read models:
 * `/performance/teams/:teamId` (identity, totals, status and priority counts),
 * `/performance/teams/:teamId/members` (complete membership),
 * `/dashboard/trends?teamId=` (completion series) and `/kpi/workspace?teamId=`
 * (configured targets and linked objectives). No endpoint accepts a client
 * scope id, and no management action is exposed here.
 */
export const TeamKpiDashboard = ({ teamId }: { teamId: string }) => {
  const team = useTeamPerformance(teamId);
  const members = useTeamMemberPerformance(teamId);
  const trend = useDashboardTrends(DEFAULT_DAYS, teamId);
  const workspace = useKpiWorkspace(teamId);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);

  const data = team.data;
  const state: "loading" | "ready" | "error" = team.loading
    ? "loading"
    : team.error || !data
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

  const memberRows = members.data ? buildTeamMemberRows(members.data.data) : null;

  const exportReport = useCallback(async () => {
    setExporting(true);
    setExportError(false);
    try {
      const result = await apiDownload(`/exports/performance/teams/${teamId}`, {
        query: { format: "xlsx" },
      });
      triggerBrowserDownload({
        ...result,
        fallbackFilename: "operix-team-performance.xlsx",
      });
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }, [teamId]);

  return (
    <div
      className="@container flex w-full min-w-0 flex-col gap-3 min-[1700px]:h-full"
      data-kpi-content=""
    >
      <TeamKpiHeader
        teamId={teamId}
        teamName={data?.team.name ?? null}
        onExport={() => void exportReport()}
        exporting={exporting}
        exportError={exportError}
      />

      <TeamKpiIdentityBand
        team={data?.team ?? null}
        cards={cards}
        state={state}
        onRetry={() => void team.refresh()}
      />

      <div
        className="grid min-w-0 grid-cols-1 gap-3 @min-[62rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] min-[1700px]:min-h-[312px] min-[1700px]:flex-[1.13] min-[1700px]:grid-rows-[minmax(0,1fr)]"
        data-kpi-row="primary"
      >
        <KpiOverviewPanel
          rows={overviewRows}
          loading={state === "loading"}
          error={state === "error"}
          onRetry={() => void team.refresh()}
          note="Team-wide indicators at a glance."
        />
        <PerformanceTrendPanel
          points={trend.trends?.completionTrend ?? []}
          days={trend.days}
          onDaysChange={trend.setDays}
          loading={trend.loading}
          error={Boolean(trend.error)}
          onRetry={() => void trend.refresh()}
          note="Tasks the Team completed per day over the selected window."
          seriesLabel="Team tasks completed"
          emptyLabel="No Team completions in this window."
        />
      </div>

      <div
        className="grid min-w-0 grid-cols-1 gap-3 @min-[40rem]:grid-cols-2 @min-[68rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.13fr)_minmax(0,1fr)] min-[1700px]:min-h-[275px] min-[1700px]:flex-1 min-[1700px]:grid-rows-[minmax(0,1fr)]"
        data-kpi-row="lower"
      >
        <TaskStatusDistributionPanel
          counts={data?.workload.statusCounts ?? null}
          loading={state === "loading"}
          error={state === "error"}
          onRetry={() => void team.refresh()}
          note="Breakdown of Team tasks by current status."
          emptyLabel="No tasks assigned to this Team yet."
        />
        <TeamObjectivesPanel
          workspace={workspace.data}
          loading={workspace.loading}
          error={Boolean(workspace.error)}
          onRetry={() => void workspace.refresh()}
        />
        <div className="flex min-w-0 @min-[40rem]:col-span-2 @min-[68rem]:col-span-1">
          <TeamMemberPerformancePanel
            members={memberRows}
            loading={members.loading}
            error={Boolean(members.error)}
            onRetry={() => void members.refresh()}
          />
        </div>
      </div>
      <PeriodGoalTracker teamId={teamId} />
    </div>
  );
};
