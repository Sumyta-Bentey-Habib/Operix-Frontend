/**
 * UI-TEAM-DETAIL-F1 - pure derivations for the Single Team Detail workspace.
 *
 * Every number on the page comes from an authorised read model:
 * `/teams/:teamId` for Team identity, `/performance/teams/:teamId` for the
 * current Admin, complete member counts and all-time task metrics,
 * `/performance/teams/:teamId/members` for the complete membership and
 * `/kpi/workspace?teamId=` for linked objectives.
 *
 * Nothing is invented: a missing value is printed as an absence marker rather
 * than a fabricated zero, and status percentages are computed from the whole
 * status population.
 */

import { formatCount, formatPercent } from "@/features/performance/components/KpiShared";
import type { KpiWorkspace } from "@/features/performance/api/kpi-workspace.api";
import type {
  MemberPerformanceSummary,
  PerformanceMetrics,
  WorkloadMetrics,
} from "@/features/performance/types/performance.types";
import type { UserStatus } from "@/types/auth";
import type { TeamDetailGlyphKind } from "./team-detail-glyphs";

export type TeamDetailTone = "positive" | "critical" | "caution" | "brand" | "neutral";

export const initialsOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "—";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/* -------------------------------------------------------------------------- */
/*  Summary cards (Total / Completed / In Progress / Overdue)                 */
/* -------------------------------------------------------------------------- */

export type TeamSummaryCardKey = "totalTasks" | "completed" | "inProgress" | "overdue";

export interface TeamSummaryCard {
  key: TeamSummaryCardKey;
  label: string;
  value: string;
  glyph: TeamDetailGlyphKind;
  tone: TeamDetailTone;
  description: string;
}

export const buildTeamSummaryCards = (
  performance: PerformanceMetrics,
  workload: WorkloadMetrics,
): TeamSummaryCard[] => [
  {
    key: "totalTasks",
    label: "Total Tasks",
    value: formatCount(performance.totalTasks),
    glyph: "tasks",
    tone: "brand",
    description: `Total tasks: ${formatCount(performance.totalTasks)}.`,
  },
  {
    key: "completed",
    label: "Completed",
    value: formatCount(performance.completedTasks),
    glyph: "check-circle",
    tone: "positive",
    description: `Completed tasks: ${formatCount(performance.completedTasks)}.`,
  },
  {
    key: "inProgress",
    label: "In Progress",
    value: formatCount(workload.statusCounts.IN_PROGRESS),
    glyph: "clock",
    tone: "caution",
    description: `Tasks in progress: ${formatCount(workload.statusCounts.IN_PROGRESS)}.`,
  },
  {
    key: "overdue",
    label: "Overdue",
    value: formatCount(workload.overdueTasks),
    glyph: "alert",
    tone: workload.overdueTasks > 0 ? "critical" : "neutral",
    description: `Overdue tasks: ${formatCount(workload.overdueTasks)} of ${formatCount(
      workload.activeTasks,
    )} active.`,
  },
];

export const buildPlaceholderSummaryCards = (): TeamSummaryCard[] => [
  {
    key: "totalTasks",
    label: "Total Tasks",
    value: "—",
    glyph: "tasks",
    tone: "brand",
    description: "Total tasks are not available yet.",
  },
  {
    key: "completed",
    label: "Completed",
    value: "—",
    glyph: "check-circle",
    tone: "positive",
    description: "Completed tasks are not available yet.",
  },
  {
    key: "inProgress",
    label: "In Progress",
    value: "—",
    glyph: "clock",
    tone: "caution",
    description: "Tasks in progress are not available yet.",
  },
  {
    key: "overdue",
    label: "Overdue",
    value: "—",
    glyph: "alert",
    tone: "neutral",
    description: "Overdue tasks are not available yet.",
  },
];

/* -------------------------------------------------------------------------- */
/*  Complete Team membership                                                  */
/* -------------------------------------------------------------------------- */

export const TEAM_MEMBER_STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
};

export const teamMemberStatusTone = (status: UserStatus): TeamDetailTone =>
  status === "ACTIVE" ? "positive" : status === "INACTIVE" ? "caution" : "critical";

export interface TeamMemberRow {
  id: string;
  name: string;
  employeeId: string | null;
  designation: string;
  status: UserStatus;
  statusLabel: string;
  statusTone: TeamDetailTone;
  /** Every TeamMember is an ordinary Member; Team Admin is a separate ADMIN user. */
  roleLabel: string;
  initials: string;
  href: string;
  description: string;
}

export const buildTeamMemberRows = (members: MemberPerformanceSummary[]): TeamMemberRow[] =>
  members.map(({ member }) => {
    const designation = member.designation?.trim() || "Not set";
    return {
      id: member.id,
      name: member.name,
      employeeId: member.employeeId,
      designation,
      status: member.status,
      statusLabel: TEAM_MEMBER_STATUS_LABEL[member.status],
      statusTone: teamMemberStatusTone(member.status),
      roleLabel: "Member",
      initials: initialsOf(member.name),
      href: `/members/${member.id}`,
      description: `${member.name}, ${TEAM_MEMBER_STATUS_LABEL[member.status]}, ${designation}.`,
    };
  });

/* -------------------------------------------------------------------------- */
/*  Linked objectives                                                         */
/* -------------------------------------------------------------------------- */

export interface TeamObjectiveRow {
  id: string;
  title: string;
  completed: number;
  eligible: number;
  progressLabel: string;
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
    progressLabel: formatPercent(objective.progress),
    description:
      objective.progress === null
        ? `${objective.title}: no eligible linked tasks yet.`
        : `${objective.title}: ${formatCount(objective.completed)} of ${formatCount(
            objective.eligible,
          )} linked tasks completed (${objective.progress}%).`,
  }));
