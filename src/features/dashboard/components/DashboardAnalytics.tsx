import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { canSeeNavigationItem } from "@/lib/auth/permissions";
import { useDashboardAnalytics } from "../hooks/use-dashboard-analytics";
import { useDashboardTopContributors } from "../hooks/use-dashboard-top-contributors";
import { DashboardAnalyticsHeader } from "./DashboardAnalyticsHeader/DashboardAnalyticsHeader";
import { DashboardAttention } from "./DashboardAttention";
import { SectionShell } from "./SectionShell/SectionShell";
import { DashboardOverviewContent } from "./RoleDashboards/DashboardOverviewContent";
import type { ExecutiveKpiComparisonState } from "./KpiGrid/executive-task-kpis";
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
  const {
    viewer,
    hydrationStatus,
    profileName,
    normalizedOverview,
    overviewState,
    workloadState,
    trendState,
    comparisonState,
    tasksState,
  } = useDashboardAnalytics();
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

  /*
   * The workload read has no section of its own on this page, but it still feeds
   * the Admin and Member priority panel (and the status distribution fallback).
   * Its failure is therefore reported here instead of passing silently. The Super
   * Admin composition draws nothing from it.
   */
  const workloadFailed = viewer?.role !== "SUPER_ADMIN" && Boolean(workloadState.error);

  /*
   * Only a current response for this viewer's role may supply figures. A failed
   * read, or one left over from another role, is treated as no data.
   */
  const currentWorkload =
    !workloadState.error && workloadState.workload?.role === viewer?.role
      ? workloadState.workload
      : null;

  /*
   * UI-DASH-S4: the four executive cards must tell three states apart. A
   * measured response is `ready`, a failed request is `unavailable`, and the
   * in-flight (or not-yet-started) request is `loading` so the cards can stay
   * quiet instead of claiming history is missing.
   */
  const kpiComparisonState: ExecutiveKpiComparisonState = comparisonState?.comparison
    ? "ready"
    : comparisonState?.error
      ? "unavailable"
      : "loading";

  if (hydrationStatus === "IDLE" || hydrationStatus === "LOADING") {
    return <LoadingState message="Loading Dashboard..." />;
  }

  if (!viewer) {
    return <ErrorState title="Dashboard unavailable" message="Sign in to view Dashboard." />;
  }

  return (
    <div
      className={`${styles.layout} grow min-h-0 grid-rows-[auto_auto_minmax(0,1fr)] min-[1280px]:gap-4! min-[1280px]:[@media(max-height:1000px)]:gap-2.5!`}
      data-role={viewer.role}
      data-dashboard-layout=""
    >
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
        {/*
         * UI-LAYOUT-G1: one in-flow child, so the section's single grid row
         * stretches to the height the page hands it. The notices keep their
         * content height (they are not `flex-1`); the overview below takes the
         * remainder, which is what lets its two rows grow on a tall desktop.
         */}
        <div className="flex min-h-0 flex-col gap-4">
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
          {workloadFailed ? (
            <div className={styles.sectionNotice}>
              <span role="status">{DASHBOARD_STRINGS.sections.workloadUnavailable}</span>
              <button
                type="button"
                className={styles.sectionNoticeAction}
                onClick={() => void workloadState.refresh()}
              >
                {DASHBOARD_STRINGS.sections.retry}
              </button>
            </div>
          ) : null}

          {normalizedOverview ? (
            <DashboardOverviewContent
              overview={normalizedOverview}
              workload={currentWorkload}
              workloadLoading={workloadState.loading}
              tasks={tasksState.tasks}
              trends={trendState.trends}
              trendLoading={trendState.loading}
              days={trendState.days}
              setDays={trendState.setDays}
              topContributors={topContributorsState}
              kpiComparison={comparisonState?.comparison ?? null}
              kpiComparisonState={kpiComparisonState}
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
        </div>
      </SectionShell>
    </div>
  );
};
