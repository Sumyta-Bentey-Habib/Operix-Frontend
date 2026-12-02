import { useState } from "react";
import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { canSeeNavigationItem } from "@/lib/auth/permissions";
import { useDashboardAnalytics } from "../hooks/use-dashboard-analytics";
import { useDashboardAiBrief } from "../hooks/use-dashboard-ai-brief";
import { useDashboardTopContributors } from "../hooks/use-dashboard-top-contributors";
import { DashboardAiBrief } from "./DashboardAiBrief/DashboardAiBrief";
import type { DashboardAiPeriod } from "../types/dashboard-ai.types";
import { DashboardAnalyticsHeader } from "./DashboardAnalyticsHeader/DashboardAnalyticsHeader";
import { DashboardAttention } from "./DashboardAttention";
import { SectionShell } from "./SectionShell/SectionShell";
import { DashboardOverviewContent } from "./RoleDashboards/DashboardOverviewContent";
import { DashboardWorkloadContent } from "./WorkloadContent/WorkloadContent";
import { resolveOverviewSectionState } from "../utils/dashboard-section-state";
export { StatusPieChart } from "./KpiGrid/KpiGrid";
export { CompletionTrendChart } from "./CompletionTrendChart/CompletionTrendChart";
export { DashboardRecentActivity } from "./RecentFeed/RecentFeed";
export { DashboardRecentNotifications } from "./RecentFeed/RecentFeed";
export { DashboardWorkloadContent } from "./WorkloadContent/WorkloadContent";
export { AdminDashboard } from "./RoleDashboards/AdminDashboard";
export { MemberDashboard } from "./RoleDashboards/MemberDashboard";
export { SuperAdminDashboard } from "./RoleDashboards/SuperAdminDashboard";

import styles from "./DashboardAnalytics.module.css";

export const DashboardAnalytics = () => {
  const [aiPeriod, setAiPeriod] = useState<DashboardAiPeriod>("LAST_7_DAYS");
  const {
    viewer,
    hydrationStatus,
    displayName,
    profileName,
    normalizedOverview,
    overviewState,
    workloadState,
    trendState,
    tasksState,
  } = useDashboardAnalytics();
  const canUseAiBrief = viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";
  const aiBriefState = useDashboardAiBrief(aiPeriod, canUseAiBrief);
  /*
   * UI-D05-C3-B3: the leaderboard is its own independent read. It stays disabled
   * until a viewer exists, so no request is issued while the session is unknown,
   * and it is keyed by the viewer so a role change cannot leave another role's
   * ranking on screen.
   */
  const topContributorsState = useDashboardTopContributors(
    Boolean(viewer),
    viewer ? `${viewer.role}:${viewer.userId}` : "",
  );

  /**
   * UI-D04-A: the Overview section is driven by the overview request only. A
   * failing trend request must not hide KPIs that already loaded; it becomes a
   * non-blocking notice instead. See `dashboard-section-state.ts`.
   */
  const overviewSection = resolveOverviewSectionState({
    overview: {
      loading: overviewState.loading,
      error: overviewState.error,
      hasData: Boolean(normalizedOverview),
    },
    trends: { loading: trendState.loading, error: trendState.error },
  });

  if (hydrationStatus === "IDLE" || hydrationStatus === "LOADING") {
    return <LoadingState message="Loading Dashboard..." />;
  }

  if (!viewer) {
    return <ErrorState title="Dashboard unavailable" message="Sign in to view Dashboard." />;
  }

  return (
    <div className={styles.layout} data-role={viewer.role} data-dashboard-layout="">
      <DashboardAnalyticsHeader
        role={viewer.role}
        overview={normalizedOverview}
        displayName={profileName}
      />
      <DashboardAttention
        overview={normalizedOverview}
        loading={overviewSection.status === "loading"}
        canViewTasks={canSeeNavigationItem(viewer, "tasks")}
      />

      {/*
       * UI-D05-VP1: the Overview section keeps its heading for assistive
       * technology but no longer paints a visible "Overview" band with an
       * "Executive operational overview and performance trends" sentence. The
       * introduction already says what the page is; repeating it here cost
       * ~52px of vertical space before the first metric.
       */}
      <SectionShell
        title={DASHBOARD_STRINGS.sections.overviewTitle}
        hideHeading
        loading={overviewSection.status === "loading"}
        error={overviewSection.status === "error" ? overviewState.error : null}
        onRetry={() => {
          void overviewState.refresh();
          void trendState.refresh();
          void tasksState.refresh();
        }}
      >
        {overviewSection.trendFailed ? (
          <div className={styles.sectionNotice}>
            <span role="status">{DASHBOARD_STRINGS.sections.trendUnavailable}</span>
            <button
              type="button"
              className={styles.sectionNoticeAction}
              onClick={() => void trendState.refresh()}
            >
              {DASHBOARD_STRINGS.sections.retry}
            </button>
          </div>
        ) : null}

        {normalizedOverview ? (
          <DashboardOverviewContent
            overview={normalizedOverview}
            workload={workloadState.workload}
            tasks={tasksState.tasks}
            trends={trendState.trends}
            trendLoading={trendState.loading}
            days={trendState.days}
            setDays={trendState.setDays}
            topContributors={topContributorsState}
          />
        ) : (
          <div className={styles.sectionMessage}>
            <p className={styles.sectionMessageTitle}>
              {DASHBOARD_STRINGS.sections.emptyOverviewTitle}
            </p>
            <p className={styles.sectionMessageBody}>
              {DASHBOARD_STRINGS.sections.emptyOverviewMessage}
            </p>
            <button
              type="button"
              className={styles.sectionMessageAction}
              onClick={() => {
                void overviewState.refresh();
                void trendState.refresh();
                void tasksState.refresh();
              }}
            >
              {DASHBOARD_STRINGS.sections.retry}
            </button>
          </div>
        )}
      </SectionShell>

      {/*
       * UI-D04-A: the AI brief is advisory, so it sits after the measured
       * Overview and before Workload. Ordering only - authorization, manual
       * generation, API calls and state are unchanged.
       */}
      {canUseAiBrief && (
        <DashboardAiBrief
          brief={aiBriefState.brief}
          period={aiPeriod}
          onPeriodChange={setAiPeriod}
          pending={aiBriefState.pending}
          error={aiBriefState.error}
          onGenerate={() => void aiBriefState.generate()}
        />
      )}

      <SectionShell
        title={DASHBOARD_STRINGS.sections.workloadTitle}
        description={DASHBOARD_STRINGS.sections.workloadDesc}
        loading={workloadState.loading}
        error={workloadState.error}
        onRetry={workloadState.refresh}
      >
        {workloadState.workload ? (
          <DashboardWorkloadContent
            workload={workloadState.workload}
            tasks={tasksState.tasks}
            displayName={displayName}
            setPage={workloadState.setPage}
          />
        ) : (
          <div className={styles.sectionMessage}>
            <p className={styles.sectionMessageTitle}>
              {DASHBOARD_STRINGS.sections.emptyWorkloadTitle}
            </p>
            <p className={styles.sectionMessageBody}>
              {DASHBOARD_STRINGS.sections.emptyWorkloadMessage}
            </p>
            <button
              type="button"
              className={styles.sectionMessageAction}
              onClick={() => void workloadState.refresh()}
            >
              {DASHBOARD_STRINGS.sections.retry}
            </button>
          </div>
        )}
      </SectionShell>
    </div>
  );
};
