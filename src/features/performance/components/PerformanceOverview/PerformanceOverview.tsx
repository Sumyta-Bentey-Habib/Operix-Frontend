"use client";

import { useState } from "react";
import { CalendarIcon } from "@/components/icons/CalendarIcon";
import { DownloadIcon } from "@/components/icons/DownloadIcon";
import { ReportsIcon } from "@/components/icons/ReportsIcon";
import { ErrorState } from "@/components/ui/ErrorState";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/context/AuthContext";
import { useDashboardTrends } from "@/features/dashboard/hooks/use-dashboard-trends";
import {
  DASHBOARD_TREND_DAYS,
  type DashboardTrendDays,
} from "@/features/dashboard/types/dashboard.types";
import { triggerBrowserDownload } from "@/features/files/utils/browser-download";
import { apiDownload } from "@/lib/api";
import type { OperixViewer } from "@/types/auth";
import { MemberKpiDashboard } from "../MemberKpiDashboard";
import { PerformanceTeamFilter } from "../PerformanceTeamFilter";
import { ContributorLeaderboard } from "./ContributorLeaderboard";
import { OperationalKpiWorkspace } from "./OperationalKpiWorkspace";
import { PerformanceAnalytics, performanceButton } from "./PerformanceAnalytics";
import { PeriodGoalTracker } from "../PeriodGoalTracker/PeriodGoalTracker";

const DEFAULT_TREND_DAYS = 30;

function ManagementPerformance({ viewer }: { viewer: OperixViewer }) {
  const trend = useDashboardTrends(DEFAULT_TREND_DAYS);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const canFilter = viewer.role === "SUPER_ADMIN";
  const [teamId, setTeamId] = useState("");

  const exportMembers = async () => {
    setExporting(true);
    setExportError(false);
    try {
      const result = await apiDownload("/exports/performance/members", {
        query: { format: "xlsx", teamId: teamId || undefined },
      });
      triggerBrowserDownload({ ...result, fallbackFilename: "operix-member-performance.xlsx" });
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="@container flex w-full min-w-0 grow flex-col gap-2 lg:-mt-2.5">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-0.5">
        <div className="flex items-start gap-2.5">
          <span aria-hidden="true" className="pt-1 text-brand">
            <ReportsIcon size={27} />
          </span>
          <div>
            <h1 className="text-2xl leading-tight font-bold text-balance text-ink">KPIs</h1>
            <p className="text-[13px] leading-tight text-pretty text-ink-secondary">
              Monitor task execution and workload across your authorized scope.
            </p>
          </div>
        </div>
        <button
          type="button"
          className={performanceButton}
          disabled={exporting}
          onClick={() => void exportMembers()}
        >
          <span aria-hidden="true">
            <DownloadIcon size={17} />
          </span>
          {exporting ? "Exporting…" : "Export XLSX"}
        </button>
      </header>
      {exportError && (
        <p role="alert" className="text-sm text-critical">
          Could not export Member Performance. Try again.
        </p>
      )}
      <div
        aria-label="KPI filters"
        className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg"
      >
        <div className="flex min-h-8 items-center gap-2 rounded-[9px] border border-line bg-field px-2.5 text-xs font-semibold text-ink-secondary">
          <span aria-hidden="true" className="text-ink">
            <CalendarIcon size={16} />
          </span>
          <span>Trend window</span>
          <GlideSelect
            options={DASHBOARD_TREND_DAYS.map((days) => ({
              value: String(days),
              label: `Last ${days} Days`,
            }))}
            value={String(trend.days)}
            onChange={(next) => trend.setDays(Number(next) as DashboardTrendDays)}
            ariaLabel="Trend window"
            variant="plain"
            size="auto"
            className="min-w-0"
            triggerClassName="min-h-7 min-w-0 rounded px-1 text-sm font-normal text-ink"
          />
        </div>
        {canFilter && <PerformanceTeamFilter selectedTeamId={teamId} onChange={setTeamId} />}
        <button
          type="button"
          className={`${performanceButton} min-h-8 sm:ml-auto`}
          disabled={trend.days === DEFAULT_TREND_DAYS && !teamId}
          onClick={() => {
            trend.setDays(DEFAULT_TREND_DAYS);
            setTeamId("");
          }}
        >
          Reset
        </button>
      </div>
      <PerformanceAnalytics
        viewer={viewer}
        points={trend.trends?.completionTrend ?? []}
        trendLoading={trend.loading}
        trendError={trend.error}
      />
      <OperationalKpiWorkspace
        key={teamId}
        teamId={teamId}
        canConfigure={canFilter}
        leaderboard={<ContributorLeaderboard viewer={viewer} />}
      />
      <PeriodGoalTracker key={`periods-${teamId}`} teamId={teamId || undefined} />
    </div>
  );
}

export const PerformanceOverview = () => {
  const { viewer, hydrationStatus } = useAuth();

  if (hydrationStatus === "IDLE" || hydrationStatus === "LOADING") {
    return <LoadingState message="Loading Performance..." />;
  }

  if (!viewer) {
    return <ErrorState title="Performance unavailable" message="Sign in to view Performance." />;
  }

  if (viewer.role === "MEMBER") {
    return <MemberKpiDashboard memberId={viewer.userId} />;
  }

  return (
    <ManagementPerformance
      key={JSON.stringify([viewer.userId, viewer.role, viewer.scope])}
      viewer={viewer}
    />
  );
};
