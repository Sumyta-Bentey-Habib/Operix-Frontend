/**
 * Dashboard section presentation state (UI-D04-A).
 *
 * The Dashboard Overview section used to gate on BOTH the overview request and
 * the completion-trend request:
 *
 *   loading={overviewState.loading || trendState.loading}
 *   error={overviewState.error || trendState.error}
 *
 * That coupling meant a slow or failing trend request hid KPI values that had
 * already loaded successfully. This helper keeps the two concerns separate:
 *
 * - the Overview section is driven only by the overview request;
 * - a trend failure becomes a non-blocking notice while KPIs stay visible.
 *
 * It is a pure function on purpose: section-state bugs are cheap to test here
 * and impossible to test through the hooks without mocking them.
 */

export type DashboardSectionStatus = "loading" | "error" | "empty" | "ready";

export interface DashboardSectionState {
  status: DashboardSectionStatus;
  /**
   * True only when the section has usable content to protect AND the supporting
   * trend request failed. Never true while the section itself is loading or
   * failed, because the section-level state already explains the situation.
   */
  trendFailed: boolean;
}

export interface OverviewSectionInput {
  overview: {
    loading: boolean;
    error: unknown;
    hasData: boolean;
  };
  trends: {
    loading: boolean;
    error: unknown;
  };
}

export const resolveOverviewSectionState = ({
  overview,
  trends,
}: OverviewSectionInput): DashboardSectionState => {
  const status: DashboardSectionStatus = overview.loading
    ? "loading"
    : overview.error
      ? "error"
      : overview.hasData
        ? "ready"
        : "empty";

  const trendFailed = status === "ready" && Boolean(trends.error) && !trends.loading;

  return { status, trendFailed };
};
