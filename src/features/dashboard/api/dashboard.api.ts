import { apiRequest } from "@/lib/api";
import type { QueryParams } from "@/lib/api";
import type {
  AdminRiskTeamsResponse,
  DashboardKpiComparisonResponse,
  DashboardOverviewResponse,
  DashboardTopContributorsResponse,
  DashboardTrendQuery,
  DashboardTrendsResponse,
  DashboardWorkloadQuery,
  DashboardWorkloadResponse,
} from "../types/dashboard.types";
import type { DashboardAiBriefResponse, DashboardAiPeriod } from "../types/dashboard-ai.types";

export const dashboardApi = {
  getOverview: (options?: { signal?: AbortSignal }): Promise<DashboardOverviewResponse> =>
    apiRequest("/dashboard/overview", {
      signal: options?.signal,
    }),

  getWorkload: (
    query?: DashboardWorkloadQuery,
    options?: { signal?: AbortSignal },
  ): Promise<DashboardWorkloadResponse> =>
    apiRequest("/dashboard/workload", {
      query: query as QueryParams | undefined,
      signal: options?.signal,
    }),

  getTrends: (
    query: DashboardTrendQuery,
    options?: { signal?: AbortSignal },
  ): Promise<DashboardTrendsResponse> =>
    apiRequest("/dashboard/trends", {
      query: { days: query.days, teamId: query.teamId },
      signal: options?.signal,
    }),

  /**
   * Top Contributors. The reporting window, ranking policy and viewer scope are
   * fixed by the backend: no query parameter is sent, so the client cannot widen
   * the population it is allowed to see.
   */
  getTopContributors: (options?: {
    signal?: AbortSignal;
  }): Promise<DashboardTopContributorsResponse> =>
    apiRequest("/dashboard/top-contributors", {
      signal: options?.signal,
    }),

  /**
   * Previous-period executive counts. The window is fixed server-side; no
   * parameter is sent, so a caller cannot choose a flattering baseline.
   */
  getKpiComparison: (options?: { signal?: AbortSignal }): Promise<DashboardKpiComparisonResponse> =>
    apiRequest("/dashboard/kpi-comparison", {
      signal: options?.signal,
    }),

  getAtRiskTeams: (options?: { signal?: AbortSignal }): Promise<AdminRiskTeamsResponse> =>
    apiRequest("/dashboard/at-risk-teams", {
      signal: options?.signal,
    }),

  generateAiBrief: (
    period: DashboardAiPeriod,
    options?: { signal?: AbortSignal },
  ): Promise<DashboardAiBriefResponse> =>
    apiRequest("/dashboard/ai-brief", {
      method: "POST",
      query: { period },
      signal: options?.signal,
    }),
};
