import { apiRequest } from "@/lib/api";

export type KpiMetric = "COMPLETED_TASKS" | "ON_TIME_COMPLETION_RATE";
type KpiTeam = { id: string; name: string } | null;

export interface KpiWorkspace {
  period: string;
  currentPeriod: string;
  objectives: {
    id: string;
    title: string;
    team: KpiTeam;
    eligible: number;
    completed: number;
    progress: number | null;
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

export const kpiWorkspaceApi = {
  get: (query: { teamId?: string; period?: string }, signal: AbortSignal) =>
    apiRequest<KpiWorkspace>("/kpi/workspace", { query, signal }),
  createObjective: (json: { title: string; taskIds: string[]; teamId?: string }) =>
    apiRequest<{ id: string }>("/kpi/objectives", { method: "POST", json }),
  saveTarget: (json: { period: string; metric: KpiMetric; target: number; teamId?: string }) =>
    apiRequest<{ id: string }>("/kpi/targets", { method: "PUT", json }),
};
