import { apiRequest } from "@/lib/api";

export type KpiMetric = "COMPLETED_TASKS" | "ON_TIME_COMPLETION_RATE";
export type KpiCadence = "MONTHLY" | "WEEKLY";
export type KpiUnavailableReason = "FUTURE_PERIOD" | "NO_COMPLETED_WITH_DEADLINE";
type KpiTeam = { id: string; name: string } | null;

export interface KpiObjectiveLinkedTask {
  id: string;
  title: string;
  referenceCode: string;
  status: string;
}

export interface KpiWorkspace {
  period: string;
  currentPeriod: string;
  currentWeek?: string;
  objectives: {
    id: string;
    title: string;
    description?: string | null;
    team: KpiTeam;
    eligible: number;
    completed: number;
    progress: number | null;
    linkedTasks?: KpiObjectiveLinkedTask[];
  }[];
  objectivesTruncated: boolean;
  targets: {
    id: string;
    team: KpiTeam;
    metric: KpiMetric;
    target: number;
    actual: number | null;
    variance: number | null;
    attainment: number | null;
    met: boolean | null;
    period?: string;
    cadence?: KpiCadence;
    unavailableReason?: KpiUnavailableReason | null;
    goalAchieved?: boolean;
  }[];
  monthly: {
    period: string;
    configured: number;
    measurable: number;
    met: number;
    percent: number | null;
  }[];
  insights: string[];
  recommendations: string[];
}

export interface KpiPeriodTarget {
  id: string;
  team: KpiTeam;
  period: string;
  cadence: KpiCadence;
  metric: KpiMetric;
  target: number;
  actual: number | null;
  variance: number | null;
  attainment: number | null;
  met: boolean | null;
  remaining: number | null;
  unavailableReason: KpiUnavailableReason | null;
  goalAchieved: boolean;
}

export interface KpiPeriodHistoryRow {
  period: string;
  configured: number;
  measurable: number;
  met: number;
  percent: number | null;
  goalAchieved: boolean;
}

export interface KpiPeriodPerformance {
  cadence: KpiCadence;
  period: string;
  currentPeriod: string;
  timezone: string;
  targets: KpiPeriodTarget[];
  history: KpiPeriodHistoryRow[];
  insights: string[];
  recommendations: string[];
}

export const kpiWorkspaceApi = {
  get: (query: { teamId?: string; period?: string }, signal: AbortSignal) =>
    apiRequest<KpiWorkspace>("/kpi/workspace", { query, signal }),
  getPeriods: (
    query: { teamId?: string; cadence?: KpiCadence; period?: string },
    signal: AbortSignal,
  ) => apiRequest<KpiPeriodPerformance>("/kpi/periods", { query, signal }),
  createObjective: (json: {
    title: string;
    description?: string;
    taskIds: string[];
    teamId?: string;
  }) => apiRequest<{ id: string }>("/kpi/objectives", { method: "POST", json }),
  updateObjective: (
    objectiveId: string,
    json: { title?: string; description?: string; taskIds?: string[] },
  ) =>
    apiRequest<{ id: string }>(`/kpi/objectives/${objectiveId}`, {
      method: "PATCH",
      json,
    }),
  saveTarget: (json: {
    period: string;
    metric: KpiMetric;
    target: number;
    cadence?: KpiCadence;
    teamId?: string;
  }) => apiRequest<{ id: string }>("/kpi/targets", { method: "PUT", json }),
};
