import { describe, expect, it } from "vitest";
import {
  buildPlaceholderSummaryCards,
  buildTeamMemberRows,
  buildTeamObjectiveRows,
  buildTeamSummaryCards,
} from "@/features/teams/components/TeamDetails/team-detail-metrics";
import type {
  MemberPerformanceSummary,
  PerformanceMetrics,
  WorkloadMetrics,
} from "@/features/performance/types/performance.types";

const statusCounts = {
  PENDING: 1,
  ASSIGNED: 2,
  IN_PROGRESS: 3,
  SUBMITTED: 1,
  UNDER_REVIEW: 1,
  COMPLETED: 8,
  REVISION_REQUIRED: 1,
  RESUBMITTED: 0,
  CANCELLED: 1,
};

const performance: PerformanceMetrics = {
  totalTasks: 18,
  eligibleTasks: 17,
  completedTasks: 8,
  cancelledTasks: 1,
  completionRate: 47.06,
  onTimeCompleted: 6,
  lateCompleted: 2,
  completedWithDeadline: 8,
  completedWithoutDeadline: 0,
  onTimeRate: 75,
  revisionCount: 2,
  tasksWithRevision: 1,
  averageCompletionMinutes: 120,
  completionTimeSampleCount: 8,
};

const workload: WorkloadMetrics = {
  activeTasks: 9,
  overdueTasks: 2,
  statusCounts,
  activePriorityCounts: { LOW: 2, MEDIUM: 4, HIGH: 2, URGENT: 1 },
};

describe("team-detail-metrics", () => {
  it("maps the four summary cards to exact all-time API fields", () => {
    const cards = buildTeamSummaryCards(performance, workload);

    expect(cards.map((card) => [card.key, card.label, card.value])).toEqual([
      ["totalTasks", "Total Tasks", "18"],
      ["completed", "Completed", "8"],
      ["inProgress", "In Progress", "3"],
      ["overdue", "Overdue", "2"],
    ]);
    expect(cards.find((card) => card.key === "overdue")?.tone).toBe("critical");
  });

  it("keeps a measured zero and an absence marker distinct", () => {
    const zeroCards = buildTeamSummaryCards(
      {
        ...performance,
        totalTasks: 0,
        completedTasks: 0,
      },
      {
        ...workload,
        activeTasks: 0,
        overdueTasks: 0,
        statusCounts: Object.fromEntries(
          Object.keys(statusCounts).map((key) => [key, 0]),
        ) as typeof statusCounts,
      },
    );

    expect(zeroCards.map((card) => card.value)).toEqual(["0", "0", "0", "0"]);
    expect(zeroCards.find((card) => card.key === "overdue")?.tone).toBe("neutral");

    const placeholders = buildPlaceholderSummaryCards();
    expect(placeholders.map((card) => card.value)).toEqual(["—", "—", "—", "—"]);
  });

  it("maps complete member rows with Member role, status label and member link", () => {
    const baseMember: MemberPerformanceSummary = {
      member: {
        id: "m-1",
        name: "Neha Zaveri",
        employeeId: "EMP-001",
        designation: "Manager",
        status: "ACTIVE",
        teamId: "team-1",
        teamName: "Team A",
      },
      performance,
      workload,
    };
    const rows = buildTeamMemberRows([
      baseMember,
      {
        ...baseMember,
        member: { ...baseMember.member, id: "m-2", name: "Javier R.", status: "INACTIVE" },
      },
      {
        ...baseMember,
        member: {
          ...baseMember.member,
          id: "m-3",
          name: "Nusrat H.",
          status: "SUSPENDED",
          designation: null,
          employeeId: null,
        },
      },
    ]);

    expect(rows[0]).toMatchObject({
      id: "m-1",
      initials: "NZ",
      roleLabel: "Member",
      statusLabel: "Active",
      statusTone: "positive",
      designation: "Manager",
      href: "/members/m-1",
    });
    expect(rows[1]).toMatchObject({
      statusLabel: "Inactive",
      statusTone: "caution",
    });
    expect(rows[2]).toMatchObject({
      statusLabel: "Suspended",
      statusTone: "critical",
      designation: "Not set",
      employeeId: null,
    });
  });

  it("maps linked objectives including an unmeasurable progress marker", () => {
    const rows = buildTeamObjectiveRows([
      {
        id: "o-1",
        title: "Clear the Q4 compliance backlog",
        team: { id: "team-1", name: "Team A" },
        eligible: 20,
        completed: 14,
        progress: 70,
      },
      {
        id: "o-2",
        title: "No eligible tasks yet",
        team: { id: "team-1", name: "Team A" },
        eligible: 0,
        completed: 0,
        progress: null,
      },
    ]);

    expect(rows[0]).toMatchObject({
      id: "o-1",
      title: "Clear the Q4 compliance backlog",
      completed: 14,
      eligible: 20,
      progressLabel: "70%",
    });
    expect(rows[1].progressLabel).toBe("—");
  });
});
