/**
 * UI-KPI-T1 - pure derivations for the Team KPI workspace.
 *
 * Every number on the page comes from an authorised snapshot:
 * `/performance/teams/:teamId` for Team totals, `/performance/teams/:teamId/members`
 * for the complete membership, `/dashboard/trends?teamId=` for the completion
 * series and `/kpi/workspace?teamId=` for configured targets and objectives.
 *
 * Nothing is invented: a target or attainment is only printed when the KPI
 * workspace supplies one, an unmeasurable rate is `null` (rendered as an absence
 * marker), and a measured zero stays `0`.
 */

import type { KpiMetric, KpiWorkspace } from "@/features/performance/api/kpi-workspace.api";
import type { MemberPerformanceSummary } from "@/features/performance/types/performance.types";
import type { KpiTone } from "../KpiShared";

export const TEAM_METRIC_LABEL: Record<KpiMetric, string> = {
  COMPLETED_TASKS: "Completed Tasks",
  ON_TIME_COMPLETION_RATE: "On-Time Completion",
};

const isRateMetric = (metric: KpiMetric): boolean => metric === "ON_TIME_COMPLETION_RATE";

const roundTo = (value: number, places: number): number => {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

const formatValue = (metric: KpiMetric, value: number): string =>
  `${roundTo(value, 2).toLocaleString()}${isRateMetric(metric) ? "%" : ""}`;

/* -------------------------------------------------------------------------- */
/*  Period labels                                                             */
/* -------------------------------------------------------------------------- */

/** `2026-12` -> `Dec 2026`, rendered in UTC so the label never shifts a month. */
export const formatPeriodLabel = (period: string): string => {
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) return period;
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

const formatMonthShort = (period: string): string => {
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) return period;
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
};

/* -------------------------------------------------------------------------- */
/*  Configured monthly targets                                                */
/* -------------------------------------------------------------------------- */

export interface TeamTargetRow {
  id: string;
  label: string;
  /** Formatted target with its unit. */
  target: string;
  /** Formatted measured value, or `—` when the backend reports no result. */
  actual: string;
  variance: string;
  attainment: string;
  /** 0..100 bar share; `null` when there is no measurable result. */
  share: number | null;
  met: boolean | null;
  tone: KpiTone;
  description: string;
}

export const buildTeamTargetRows = (targets: KpiWorkspace["targets"]): TeamTargetRow[] =>
  targets.map((target) => {
    const rate = isRateMetric(target.metric);
    const measured = target.actual !== null;
    const share =
      target.attainment === null ? null : Math.max(0, Math.min(100, roundTo(target.attainment, 2)));
    const tone: KpiTone = target.met === null ? "neutral" : target.met ? "positive" : "critical";
    const variance =
      target.variance === null
        ? "—"
        : `${target.variance > 0 ? "+" : ""}${roundTo(target.variance, 2).toLocaleString()}${
            rate ? " pp" : ""
          }`;
    const label = TEAM_METRIC_LABEL[target.metric];

    return {
      id: target.id,
      label,
      target: formatValue(target.metric, target.target),
      actual: target.actual === null ? "—" : formatValue(target.metric, target.actual),
      variance,
      attainment:
        target.attainment === null ? "—" : `${roundTo(target.attainment, 1).toLocaleString()}%`,
      share,
      met: target.met,
      tone,
      description: measured
        ? `${label} target ${formatValue(target.metric, target.target)}, measured ${formatValue(
            target.metric,
            target.actual as number,
          )}: ${roundTo(target.attainment ?? 0, 1)}% attainment, goal ${
            target.met ? "met" : "not met"
          }.`
        : `${label} target ${formatValue(
            target.metric,
            target.target,
          )} has no measurable result yet.`,
    };
  });

/* -------------------------------------------------------------------------- */
/*  Six-month attainment                                                      */
/* -------------------------------------------------------------------------- */

export interface TeamMonthlyBar {
  period: string;
  label: string;
  percent: number | null;
  /** 0..100 height share, 0 when the month has no measurable target. */
  height: number;
  met: number;
  measurable: number;
  configured: number;
  description: string;
}

export const buildMonthlyAttainment = (monthly: KpiWorkspace["monthly"]): TeamMonthlyBar[] =>
  monthly.map((month) => ({
    period: month.period,
    label: formatMonthShort(month.period),
    percent: month.percent,
    height: month.percent === null ? 0 : Math.max(0, Math.min(100, month.percent)),
    met: month.met,
    measurable: month.measurable,
    configured: month.configured,
    description:
      month.percent === null
        ? `${formatPeriodLabel(month.period)}: ${month.configured} configured targets, none measurable yet.`
        : `${formatPeriodLabel(month.period)}: ${month.met} of ${month.measurable} measurable targets met (${roundTo(
            month.percent,
            1,
          )}%).`,
  }));

/* -------------------------------------------------------------------------- */
/*  Linked objectives                                                         */
/* -------------------------------------------------------------------------- */

export interface TeamObjectiveRow {
  id: string;
  title: string;
  completed: number;
  eligible: number;
  progress: number | null;
  share: number | null;
  description: string;
}

export const buildTeamObjectiveRows = (
  objectives: KpiWorkspace["objectives"],
): TeamObjectiveRow[] =>
  objectives.map((objective) => ({
    id: objective.id,
    title: objective.title,
    completed: objective.completed,
    eligible: objective.eligible,
    progress: objective.progress,
    share: objective.progress === null ? null : Math.max(0, Math.min(100, objective.progress)),
    description:
      objective.progress === null
        ? `${objective.title}: no eligible linked tasks.`
        : `${objective.title}: ${objective.completed} of ${
            objective.eligible
          } linked tasks completed (${roundTo(objective.progress, 1)}%).`,
  }));

/* -------------------------------------------------------------------------- */
/*  Complete Team membership                                                  */
/* -------------------------------------------------------------------------- */

export interface TeamMemberRow {
  id: string;
  name: string;
  designation: string | null;
  completed: number;
  eligible: number;
  completionRate: number | null;
  onTimeRate: number | null;
  activeTasks: number;
  overdueTasks: number;
  /** 0..100 bar share for the completion rate. */
  share: number | null;
  initials: string;
  description: string;
}

export const initialsOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "—";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * Orders the complete membership by measured completed tasks.
 *
 * This is a contribution ordering, not a performance score: it uses one counted
 * field and states its basis in the panel note. Ties fall back to name so the
 * order is deterministic.
 */
export const buildTeamMemberRows = (members: MemberPerformanceSummary[]): TeamMemberRow[] =>
  members
    .map(({ member, performance, workload }) => ({
      id: member.id,
      name: member.name,
      designation: member.designation,
      completed: performance.completedTasks,
      eligible: performance.eligibleTasks,
      completionRate: performance.completionRate,
      onTimeRate: performance.onTimeRate,
      activeTasks: workload.activeTasks,
      overdueTasks: workload.overdueTasks,
      share:
        performance.completionRate === null
          ? null
          : Math.max(0, Math.min(100, performance.completionRate)),
      initials: initialsOf(member.name),
      description:
        performance.completionRate === null
          ? `${member.name}: no eligible tasks yet.`
          : `${member.name}: ${performance.completedTasks} of ${
              performance.eligibleTasks
            } eligible tasks completed (${Math.round(performance.completionRate)}%). ${
              workload.activeTasks
            } active, ${workload.overdueTasks} overdue.`,
    }))
    .sort((left, right) => {
      if (right.completed !== left.completed) return right.completed - left.completed;
      return left.name.localeCompare(right.name);
    });

/* -------------------------------------------------------------------------- */
/*  Panel summaries                                                           */
/* -------------------------------------------------------------------------- */

export const summariseTargets = (workspace: KpiWorkspace | null) => {
  if (!workspace) return null;
  const measurable = workspace.targets.filter((target) => target.met !== null);
  const met = measurable.filter((target) => target.met === true);
  return {
    configured: workspace.targets.length,
    measurable: measurable.length,
    met: met.length,
    percent: measurable.length ? roundTo((100 * met.length) / measurable.length, 2) : null,
  };
};
