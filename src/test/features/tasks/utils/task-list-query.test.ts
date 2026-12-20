import { describe, expect, it } from "vitest";
import {
  buildTaskListQuery,
  DEFAULT_TASK_FILTERS,
  defaultTaskView,
  filtersForTaskView,
  resolveTaskView,
  type TaskFilterState,
} from "@/features/tasks/types/task.types";
import type { OperixViewer } from "@/types/auth";

const viewer = (role: "SUPER_ADMIN" | "ADMIN" | "MEMBER"): OperixViewer => ({
  userId: role === "SUPER_ADMIN" ? "chief-1" : role === "ADMIN" ? "admin-1" : "member-1",
  role,
  status: "ACTIVE",
  scope:
    role === "SUPER_ADMIN"
      ? { type: "GLOBAL" }
      : role === "ADMIN"
        ? { type: "ADMIN", teamIds: ["team-1"] }
        : { type: "MEMBER", teamId: "team-1" },
});

describe("defaultTaskView", () => {
  it("defaults Members to My Tasks and Admins to Accessible Tasks", () => {
    expect(defaultTaskView(viewer("MEMBER"))).toBe("MY");
    expect(defaultTaskView(viewer("ADMIN"))).toBe("ACCESSIBLE");
    expect(defaultTaskView(viewer("SUPER_ADMIN"))).toBe("ACCESSIBLE");
  });

  it("ignores a view override for SUPER_ADMIN", () => {
    expect(
      resolveTaskView(viewer("SUPER_ADMIN"), {
        ...DEFAULT_TASK_FILTERS,
        view: "ALL_GLOBAL",
      }),
    ).toBe("ACCESSIBLE");
  });
});

describe("filtersForTaskView", () => {
  it("clears incompatible filters and leaves the discovery scope to the server", () => {
    const next = filtersForTaskView(
      {
        ...DEFAULT_TASK_FILTERS,
        status: "COMPLETED",
        teamId: "team-1",
        responsibleUserId: "member-1",
        q: "batch",
        priority: "HIGH",
      },
      "AVAILABLE",
    );

    expect(next.teamId).toBe("");
    expect(next.responsibleUserId).toBe("");
    expect(next.status).toBe("ALL");
    // AVAILABLE must not pin GLOBAL: the server resolves the full Open Claim
    // pool (Global plus the Member's current Team).
    expect(next.scope).toBe("ALL");
    expect(next.q).toBe("batch");
    expect(next.priority).toBe("HIGH");
  });

  it("does not touch an already cleared status when switching back to My Tasks", () => {
    const next = filtersForTaskView({ ...DEFAULT_TASK_FILTERS, view: "AVAILABLE" }, "MY");
    expect(next.status).toBe("ALL");
    expect(next.view).toBe("MY");
  });
});

describe("buildTaskListQuery view mapping", () => {
  it("sends no scope for a Member My Tasks view", () => {
    expect(buildTaskListQuery(viewer("MEMBER"), DEFAULT_TASK_FILTERS, 1, 20)).toEqual({
      page: 1,
      limit: 20,
      sort: "CREATED_AT_DESC",
    });
  });

  it("requests the server-resolved Open Claim pool for Available", () => {
    const filters: TaskFilterState = {
      ...DEFAULT_TASK_FILTERS,
      view: "AVAILABLE",
      status: "COMPLETED",
      priority: "URGENT",
      q: " fridge ",
      sort: "DUE_AT_ASC",
    };

    expect(buildTaskListQuery(viewer("MEMBER"), filters, 2, 20)).toEqual({
      page: 2,
      limit: 20,
      sort: "DUE_AT_ASC",
      q: "fridge",
      priority: "URGENT",
      claimable: true,
      status: "PENDING",
    });
  });

  it("requests every organization-visible Global Task for All Global", () => {
    expect(
      buildTaskListQuery(
        viewer("MEMBER"),
        { ...DEFAULT_TASK_FILTERS, view: "ALL_GLOBAL", status: "ASSIGNED" },
        1,
        20,
      ),
    ).toEqual({
      page: 1,
      limit: 20,
      sort: "CREATED_AT_DESC",
      status: "ASSIGNED",
      scope: "GLOBAL",
    });
  });

  it("filters an Admin My Tasks view to the viewer", () => {
    expect(
      buildTaskListQuery(viewer("ADMIN"), { ...DEFAULT_TASK_FILTERS, view: "MY" }, 1, 20),
    ).toEqual({
      page: 1,
      limit: 20,
      sort: "CREATED_AT_DESC",
      responsibleUserId: "admin-1",
    });
  });

  it("does not add a responsible filter to Admin Accessible Tasks", () => {
    expect(
      buildTaskListQuery(viewer("ADMIN"), { ...DEFAULT_TASK_FILTERS, view: "ACCESSIBLE" }, 1, 20),
    ).toEqual({
      page: 1,
      limit: 20,
      sort: "CREATED_AT_DESC",
    });
  });

  it("keeps the Admin member picker on All Global", () => {
    expect(
      buildTaskListQuery(
        viewer("ADMIN"),
        {
          ...DEFAULT_TASK_FILTERS,
          view: "ALL_GLOBAL",
          responsibleUserId: "member-1",
        },
        1,
        20,
      ),
    ).toEqual({
      page: 1,
      limit: 20,
      sort: "CREATED_AT_DESC",
      scope: "GLOBAL",
      responsibleUserId: "member-1",
    });
  });

  it("preserves the SUPER_ADMIN scope and Team controls", () => {
    expect(
      buildTaskListQuery(
        viewer("SUPER_ADMIN"),
        {
          ...DEFAULT_TASK_FILTERS,
          scope: "TEAM",
          teamId: "team-1",
          responsibleUserId: "member-1",
        },
        1,
        20,
      ),
    ).toEqual({
      page: 1,
      limit: 20,
      sort: "CREATED_AT_DESC",
      scope: "TEAM",
      teamId: "team-1",
      responsibleUserId: "member-1",
    });
  });

  it("drops the Team filter when SUPER_ADMIN selects Global scope", () => {
    expect(
      buildTaskListQuery(
        viewer("SUPER_ADMIN"),
        { ...DEFAULT_TASK_FILTERS, scope: "GLOBAL", teamId: "team-1" },
        1,
        20,
      ),
    ).toEqual({
      page: 1,
      limit: 20,
      sort: "CREATED_AT_DESC",
      scope: "GLOBAL",
    });
  });

  it("never emits assignedMemberId", () => {
    const query = buildTaskListQuery(
      viewer("ADMIN"),
      { ...DEFAULT_TASK_FILTERS, responsibleUserId: "member-1" },
      1,
      20,
    );
    expect(query).not.toHaveProperty("assignedMemberId");
    expect(query.responsibleUserId).toBe("member-1");
  });
});
