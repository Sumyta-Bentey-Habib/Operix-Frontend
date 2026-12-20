import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { DASHBOARD_METRIC_COLORS, DASHBOARD_METRIC_ITEM_COLORS } from "@/utils/dashboard-colors";
import type {
  AdminDashboardOverview,
  MemberDashboardOverview,
  SuperAdminDashboardOverview,
} from "../../types/dashboard.types";
import {
  DASHBOARD_UNAVAILABLE,
  formatDashboardMinutesOrUnavailable,
  formatDashboardNumber,
  formatDashboardQuantity,
  formatDashboardRateOrUnavailable,
} from "../../utils/dashboard-format";
import type { ModernKpiCardData, ModernKpiMetricItem } from "./KpiGrid.types";

/**
 * Role-specific operational metric cards.
 *
 * The Dashboard page no longer renders them (owner decision: the page ends at the
 * lower operational row). The definitions are kept here, unchanged, so a future
 * approved surface can render them with `ModernKpiGrid`. Callers pass an overview
 * that has already been through `normalizeDashboardOverview`.
 */

export const buildSuperAdminOperationalKpis = (
  overview: SuperAdminDashboardOverview,
): ModernKpiCardData[] => {
  /**
   * UI-D04-A: the Super Admin overview payload does not contain these metrics.
   * They are rendered as unavailable rather than as a measured zero. A real zero
   * (for example "0 Cancelled Tasks") still renders as 0.
   */
  const unavailableMetric = (label: string): ModernKpiMetricItem => ({
    label,
    value: DASHBOARD_UNAVAILABLE,
    color: DASHBOARD_METRIC_COLORS.mutedGray,
  });

  return [
    {
      title: DASHBOARD_STRINGS.cards.activeWorkload,
      badge: `${DASHBOARD_STRINGS.badges.totalPrefix} ${formatDashboardNumber(overview.kpis.totalTasks)}`,
      badgeType: "blue",
      value: formatDashboardNumber(overview.kpis.activeTasks),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.totalTasks,
          value: formatDashboardNumber(overview.kpis.totalTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.totalTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.completedTasks,
          value: formatDashboardNumber(overview.kpis.completedTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.completedTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.overdueTasks,
          value: formatDashboardNumber(overview.kpis.overdueTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.overdueTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.cancelledTasks,
          value: formatDashboardNumber(overview.kpis.cancelledTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.cancelledTasks,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.operationalScope,
      // No team count is returned for this role, so the badge cannot claim one.
      badge: `${DASHBOARD_UNAVAILABLE} ${DASHBOARD_STRINGS.units.teams}`,
      badgeType: "purple",
      // The headline counts Admins and Members together, so it must not be
      // labelled "Members" (UI-D04-A).
      value: formatDashboardQuantity(
        (overview.kpis.totalAdmins ?? 0) + (overview.kpis.totalMembers ?? 0),
        DASHBOARD_STRINGS.units.person,
        DASHBOARD_STRINGS.units.people,
      ),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.totalAdmins,
          value: formatDashboardNumber(overview.kpis.totalAdmins),
          color: DASHBOARD_METRIC_ITEM_COLORS.totalAdmins,
        },
        {
          label: DASHBOARD_STRINGS.metrics.totalMembers,
          value: formatDashboardNumber(overview.kpis.totalMembers),
          color: DASHBOARD_METRIC_ITEM_COLORS.totalMembers,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.completionRate,
      badge: DASHBOARD_STRINGS.badges.quality,
      badgeType: "emerald",
      // `null` means "no eligible tasks yet", not a measured 0% (UI-D04-B1).
      value: formatDashboardRateOrUnavailable(overview.kpis.completionRate),
      metrics: [
        unavailableMetric(DASHBOARD_STRINGS.metrics.onTimeRate),
        unavailableMetric(DASHBOARD_STRINGS.metrics.dueSoon),
        {
          label: DASHBOARD_STRINGS.metrics.revisionRequired,
          value: formatDashboardNumber(overview.kpis.revisionRequiredTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.revisionRequired,
        },
        unavailableMetric(DASHBOARD_STRINGS.metrics.averageCompletion),
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.managementReports,
      badge: `${DASHBOARD_STRINGS.badges.pendingPrefix} ${formatDashboardNumber(overview.kpis.pendingManagementReports)}`,
      badgeType: "amber",
      value: formatDashboardNumber(overview.kpis.pendingManagementReports),
      /*
       * Cancelled Tasks and Revision Required already appear in cards 1 and 3.
       * Repeating them here padded the card without adding information.
       */
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.reportsNeedingRevision,
          value: formatDashboardNumber(overview.kpis.revisionRequiredManagementReports),
          color: DASHBOARD_METRIC_ITEM_COLORS.reportsNeedingRevision,
        },
        {
          label: DASHBOARD_STRINGS.metrics.reviewQueue,
          value: formatDashboardNumber(overview.kpis.taskReviewQueue),
          color: DASHBOARD_METRIC_ITEM_COLORS.reviewQueue,
        },
      ],
    },
  ];
};

export const buildAdminOperationalKpis = (
  overview: AdminDashboardOverview,
): ModernKpiCardData[] => {
  /**
   * UI-D04-A: the Admin overview payload does not contain on-time or average
   * completion metrics. They are shown as unavailable instead of a fabricated 0.
   */
  const unavailableMetric = (label: string): ModernKpiMetricItem => ({
    label,
    value: DASHBOARD_UNAVAILABLE,
    color: DASHBOARD_METRIC_COLORS.mutedGray,
  });

  return [
    {
      title: DASHBOARD_STRINGS.cards.activeWorkload,
      badge: `${DASHBOARD_STRINGS.badges.totalPrefix} ${formatDashboardNumber(overview.kpis.totalTasks)}`,
      badgeType: "blue",
      value: formatDashboardNumber(overview.kpis.activeTasks),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.completedTasks,
          value: formatDashboardNumber(overview.kpis.completedTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.completedTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.overdueTasks,
          value: formatDashboardNumber(overview.kpis.overdueTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.overdueTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.reviewQueue,
          value: formatDashboardNumber(overview.kpis.taskReviewQueue),
          color: DASHBOARD_METRIC_ITEM_COLORS.reviewQueue,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.managedScope,
      badge: formatDashboardQuantity(
        overview.kpis.scopedTeams,
        DASHBOARD_STRINGS.units.team,
        DASHBOARD_STRINGS.units.teams,
      ),
      badgeType: "purple",
      value: formatDashboardQuantity(
        overview.kpis.scopedMembers,
        DASHBOARD_STRINGS.units.member,
        DASHBOARD_STRINGS.units.members,
      ),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.dueSoon,
          value: formatDashboardNumber(overview.kpis.dueSoonTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.dueSoon,
        },
        {
          label: DASHBOARD_STRINGS.metrics.revisionRequired,
          value: formatDashboardNumber(overview.kpis.revisionRequiredTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.revisionRequired,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.completionRate,
      badge: DASHBOARD_STRINGS.badges.efficiency,
      badgeType: "emerald",
      // Backed by `scopedCompletionRate`; `null` is "no eligible tasks", not 0%.
      value: formatDashboardRateOrUnavailable(overview.kpis.completionRate),
      metrics: [
        unavailableMetric(DASHBOARD_STRINGS.metrics.onTimeRate),
        unavailableMetric(DASHBOARD_STRINGS.metrics.averageCompletion),
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.mySubmittedReports,
      badge: DASHBOARD_STRINGS.badges.reports,
      badgeType: "amber",
      value: formatDashboardNumber(overview.kpis.mySubmittedReports),
      /*
       * Review Queue and Revision Required Tasks already appear in cards 1 and 2;
       * repeating them here added no information (UI-D04-A).
       */
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.draftReports,
          value: formatDashboardNumber(overview.kpis.myDraftReports),
          color: DASHBOARD_METRIC_ITEM_COLORS.draftReports,
        },
        {
          label: DASHBOARD_STRINGS.metrics.reportsNeedingRevision,
          value: formatDashboardNumber(overview.kpis.myRevisionRequiredReports),
          color: DASHBOARD_METRIC_ITEM_COLORS.reportsNeedingRevision,
        },
      ],
    },
  ];
};

export const buildMemberOperationalKpis = (
  overview: MemberDashboardOverview,
): ModernKpiCardData[] => {
  /*
   * UI-D04-B2: each backed metric appears exactly once across the band.
   *
   * The previous composition repeated Total Tasks (3 cards), Completed Tasks (3),
   * Due Soon (4) and Overdue Tasks (2), and repeated the revision count inside its
   * own card (headline "N Revisions" plus a "Revision Required" row) - 16 rows of
   * which only 5 carried distinct information.
   *
   * The four cards keep their titles and backed headlines. Supporting rows now give
   * each remaining metric one home:
   *
   *   My Active Tasks  -> Total (badge) + Due Soon (what is coming up)
   *   Task Quality     -> revision headline + Overdue (what already went wrong)
   *   My Performance   -> completion headline + On Time Rate + Completed + Average
   *   Unread Alerts    -> unread headline only
   *
   * The Member overview contract has no second notification metric, so Unread
   * Alerts stays headline-only instead of being padded with unrelated task counts.
   */
  return [
    {
      title: DASHBOARD_STRINGS.cards.myActiveTasks,
      badge: `${DASHBOARD_STRINGS.badges.totalPrefix} ${formatDashboardNumber(overview.kpis.myTotalTasks)}`,
      badgeType: "blue",
      value: formatDashboardNumber(overview.kpis.myActiveTasks),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.dueSoon,
          value: formatDashboardNumber(overview.kpis.myDueSoonTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.dueSoon,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.taskQuality,
      badge: DASHBOARD_STRINGS.badges.quality,
      badgeType: "amber",
      value: formatDashboardQuantity(
        overview.kpis.myRevisionRequiredTasks,
        DASHBOARD_STRINGS.units.revision,
        DASHBOARD_STRINGS.units.revisions,
      ),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.overdueTasks,
          value: formatDashboardNumber(overview.kpis.myOverdueTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.overdueTasks,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.myPerformance,
      badge: DASHBOARD_STRINGS.badges.score,
      badgeType: "emerald",
      /*
       * All three Member performance values are nullable on the backend. `null`
       * means "not enough data to calculate" and must not render as 0 / 0 min;
       * a genuine measured 0 still renders as 0% / 0 min (UI-D04-B1).
       */
      value: formatDashboardRateOrUnavailable(overview.kpis.completionRate),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.onTimeRate,
          value: formatDashboardRateOrUnavailable(overview.kpis.onTimeRate),
          color: DASHBOARD_METRIC_ITEM_COLORS.onTimeRate,
        },
        {
          label: DASHBOARD_STRINGS.metrics.completedTasks,
          value: formatDashboardNumber(overview.kpis.myCompletedTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.completedTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.averageCompletion,
          value: formatDashboardMinutesOrUnavailable(overview.kpis.averageCompletionMinutes),
          color: DASHBOARD_METRIC_ITEM_COLORS.averageCompletion,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.unreadAlerts,
      badge: DASHBOARD_STRINGS.badges.inbox,
      badgeType: "purple",
      value: formatDashboardNumber(overview.kpis.unreadNotificationCount),
      metrics: [],
    },
  ];
};
