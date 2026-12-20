import type { Admin } from "@/features/admins/types/admin.types";
import type { Member } from "@/features/members/types/member.types";
import type { PaginationMeta } from "@/types/pagination";

export interface Team {
  id: string;
  name: string;
  adminId: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamListParams {
  page: number;
  limit: number;
}

/**
 * One row of the Teams directory read model (UI-FIDELITY-P2-B).
 *
 * These counts are complete aggregates from the backend, not a page sample:
 * `memberCount` counts memberships, `objectiveCount` counts linked KPI
 * objectives, and the task figures are canonical active/overdue counts.
 */
export interface TeamDirectoryRow {
  id: string;
  name: string;
  adminId: string;
  adminName: string | null;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
  activeTasks: number;
  overdueTasks: number;
  reviewQueueTasks: number;
  revisionRequiredTasks: number;
  objectiveCount: number;
}

export interface TeamDirectoryTotals {
  teamCount: number;
  memberCount: number;
  activeTasks: number;
  overdueTasks: number;
  /** Teams with at least one overdue task. A defined rule, not a score. */
  teamsAtRisk: number;
}

export interface TeamDirectoryResponse {
  scope: "ORGANIZATION" | "TEAMS";
  data: TeamDirectoryRow[];
  meta: PaginationMeta;
  totals: TeamDirectoryTotals;
}

export interface CreateTeamInput {
  name: string;
  adminId: string;
}

export interface UpdateTeamInput {
  name?: string;
}

export interface ReassignTeamAdminInput {
  adminId: string;
}

export interface AssignTeamMemberInput {
  memberId: string;
}

export interface TransferMemberInput {
  targetTeamId: string;
}

export type PickableAdmin = Admin;
export type PickableMember = Member;
