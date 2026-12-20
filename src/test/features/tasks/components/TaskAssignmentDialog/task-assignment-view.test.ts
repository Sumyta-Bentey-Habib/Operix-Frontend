import { describe, expect, it } from "vitest";
import {
  getAssignmentScopeLabel,
  getAssignmentTeamId,
  getTaskAssignmentIdentityItems,
} from "@/features/tasks/components/TaskAssignmentDialog/task-assignment-view";
import type { Task } from "@/features/tasks/types/task.types";

const baseTask = (overrides: Partial<Task> = {}): Task => ({
  id: "task-1",
  referenceCode: "TSK-001",
  title: "Review inventory variance",
  description: null,
  remarks: null,
  priority: "HIGH",
  status: "PENDING",
  scope: "TEAM",
  dueAt: "2026-10-28T09:00:00.000Z",
  startedAt: null,
  completedAt: null,
  cancelledAt: null,
  categoryId: null,
  createdAt: "2026-10-24T00:00:00.000Z",
  updatedAt: "2026-10-24T00:00:00.000Z",
  isOverdue: false,
  ...overrides,
});

describe("Task Assignment view helpers", () => {
  it("resolves the Team from either the denormalized or public Task shape", () => {
    expect(getAssignmentTeamId(baseTask({ teamId: "team-local" }))).toBe("team-local");
    expect(
      getAssignmentTeamId(
        baseTask({ teamId: undefined, team: { id: "team-public", name: "Operations" } }),
      ),
    ).toBe("team-public");
    expect(getAssignmentTeamId(baseTask({ teamId: null, team: null }))).toBeNull();
  });

  it("labels Team, Global and Individual scope without inventing a Team name", () => {
    expect(
      getAssignmentScopeLabel(baseTask({ scope: "TEAM", team: { id: "t", name: "Operations" } })),
    ).toBe("Team · Operations");
    expect(getAssignmentScopeLabel(baseTask({ scope: "TEAM", team: null }))).toBe("Team");
    expect(getAssignmentScopeLabel(baseTask({ scope: "GLOBAL", team: null }))).toBe("Global");
    expect(getAssignmentScopeLabel(baseTask({ scope: "INDIVIDUAL", team: null }))).toBe(
      "Individual",
    );
  });

  it("builds supported Task identity items and marks missing facts truthfully", () => {
    const items = getTaskAssignmentIdentityItems(
      baseTask({
        status: "ASSIGNED",
        priority: "URGENT",
        scope: "TEAM",
        team: { id: "team-1", name: "Operations" },
        responsible: { id: "member-1", name: "Rohan Sen", role: "MEMBER" },
      }),
    );

    expect(items).toEqual([
      { label: "Status", value: "Assigned" },
      { label: "Priority", value: "Urgent" },
      { label: "Due", value: "28 Oct 2026" },
      { label: "Scope", value: "Team · Operations" },
      { label: "Current assignee", value: "Rohan Sen" },
    ]);

    expect(
      getTaskAssignmentIdentityItems(
        baseTask({
          status: "PENDING",
          priority: "MEDIUM",
          scope: "GLOBAL",
          team: null,
          dueAt: null,
          responsible: null,
        }),
      ),
    ).toEqual([
      { label: "Status", value: "Pending" },
      { label: "Priority", value: "Medium" },
      { label: "Due", value: "Not set" },
      { label: "Scope", value: "Global" },
      { label: "Current assignee", value: "Unassigned" },
    ]);
  });
});
