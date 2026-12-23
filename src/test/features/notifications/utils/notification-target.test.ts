import { describe, expect, it } from "vitest";
import { resolveNotificationTargetHref } from "@/features/notifications/utils/notification-target";

describe("resolveNotificationTargetHref", () => {
  it("links supported targets with an id for every authorized role", () => {
    expect(
      resolveNotificationTargetHref({ targetType: "TASK", targetId: "task-1" }, "MEMBER"),
    ).toBe("/tasks/task-1");
    expect(
      resolveNotificationTargetHref({ targetType: "SUBMISSION", targetId: "sub-1" }, "MEMBER"),
    ).toBe("/submissions/sub-1");
    expect(
      resolveNotificationTargetHref(
        { targetType: "INVENTORY_ASSIGNMENT", targetId: "assignment-1" },
        "MEMBER",
      ),
    ).toBe("/inventory/assignments/assignment-1");
    expect(
      resolveNotificationTargetHref(
        { targetType: "CHAT_CONVERSATION", targetId: "conversation-1" },
        "MEMBER",
      ),
    ).toBe("/connect?conversation=conversation-1");
  });

  it("links management targets only for a role authorized to open that route", () => {
    expect(resolveNotificationTargetHref({ targetType: "TEAM", targetId: "team-1" }, "ADMIN")).toBe(
      "/teams/team-1",
    );
    expect(
      resolveNotificationTargetHref({ targetType: "TEAM", targetId: "team-1" }, "SUPER_ADMIN"),
    ).toBe("/teams/team-1");
    expect(
      resolveNotificationTargetHref({ targetType: "REPORT", targetId: "report-1" }, "ADMIN"),
    ).toBe("/reports/report-1");
    expect(
      resolveNotificationTargetHref({ targetType: "TEAM_RISK", targetId: "team-1" }, "ADMIN"),
    ).toBe("/tasks?overdue=1");
    expect(
      resolveNotificationTargetHref({ targetType: "TEAM_RISK", targetId: null }, "SUPER_ADMIN"),
    ).toBe("/tasks?overdue=1");
    expect(
      resolveNotificationTargetHref({ targetType: "TEAM_RISK", targetId: "team-1" }, "MEMBER"),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref(
        { targetType: "REGISTRATION_REQUEST", targetId: "req-1" },
        "SUPER_ADMIN",
      ),
    ).toBe("/admins?tab=pending");
    expect(
      resolveNotificationTargetHref(
        { targetType: "USER_REGISTRATION", targetId: null },
        "SUPER_ADMIN",
      ),
    ).toBe("/admins?tab=pending");
  });

  it("falls back to an authorized collection route when an id is absent", () => {
    expect(resolveNotificationTargetHref({ targetType: "TASK", targetId: null }, "MEMBER")).toBe(
      "/tasks",
    );
    expect(
      resolveNotificationTargetHref({ targetType: "SUBMISSION", targetId: null }, "MEMBER"),
    ).toBe("/tasks");
    expect(resolveNotificationTargetHref({ targetType: "TEAM", targetId: null }, "ADMIN")).toBe(
      "/teams",
    );
    expect(resolveNotificationTargetHref({ targetType: "REPORT", targetId: null }, "ADMIN")).toBe(
      "/reports",
    );
    expect(
      resolveNotificationTargetHref(
        { targetType: "INVENTORY_ASSIGNMENT", targetId: null },
        "MEMBER",
      ),
    ).toBe("/inventory/assignments");
    expect(
      resolveNotificationTargetHref({ targetType: "CHAT_CONVERSATION", targetId: null }, "MEMBER"),
    ).toBe("/connect");
  });

  it("never links a Member or unresolved viewer to a restricted management route", () => {
    expect(
      resolveNotificationTargetHref({ targetType: "TEAM", targetId: "team-1" }, "MEMBER"),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref({ targetType: "TEAM", targetId: "team-1" }, null),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref({ targetType: "REPORT", targetId: "report-1" }, "MEMBER"),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref({ targetType: "REPORT", targetId: "report-1" }, null),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref(
        { targetType: "REGISTRATION_REQUEST", targetId: "req-1" },
        "ADMIN",
      ),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref(
        { targetType: "REGISTRATION_REQUEST", targetId: "req-1" },
        "MEMBER",
      ),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref(
        { targetType: "REGISTRATION_REQUEST", targetId: "req-1" },
        null,
      ),
    ).toBeNull();
  });

  it("does not invent links for recurrence targets that have no frontend route", () => {
    expect(
      resolveNotificationTargetHref(
        { targetType: "TASK_RECURRENCE", targetId: "recurrence-1" },
        "SUPER_ADMIN",
      ),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref(
        { targetType: "TASK_BATCH_RECURRENCE", targetId: "batch-1" },
        "SUPER_ADMIN",
      ),
    ).toBeNull();
  });

  it("keeps legacy unrestricted behavior only when no role context is supplied", () => {
    expect(resolveNotificationTargetHref({ targetType: "TEAM", targetId: "team-1" })).toBe(
      "/teams/team-1",
    );
    expect(
      resolveNotificationTargetHref({ targetType: "REGISTRATION_REQUEST", targetId: "req-1" }),
    ).toBe("/admins?tab=pending");
  });

  it("routes promotion notifications only to authorized destinations", () => {
    expect(
      resolveNotificationTargetHref(
        { targetType: "ADMIN_PROMOTION_REQUEST", targetId: "promotion-1" },
        "SUPER_ADMIN",
      ),
    ).toBe("/admins?tab=promotion-requests");
    expect(
      resolveNotificationTargetHref(
        { targetType: "ADMIN_PROMOTION_REQUEST", targetId: "promotion-1" },
        "ADMIN",
      ),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref(
        { targetType: "ADMIN_PROMOTION_REQUEST", targetId: "promotion-1" },
        "MEMBER",
      ),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref(
        { targetType: "ADMIN_PROMOTION_REQUEST", targetId: "promotion-1" },
        null,
      ),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref(
        { targetType: "ADMIN_PROMOTION_RESULT", targetId: "promotion-1" },
        "MEMBER",
      ),
    ).toBe("/profile?tab=access");
    expect(
      resolveNotificationTargetHref(
        { targetType: "ADMIN_PROMOTION_RESULT", targetId: "promotion-1" },
        "ADMIN",
      ),
    ).toBe("/profile?tab=access");
  });

  it("does not invent unsupported or incomplete target links", () => {
    expect(
      resolveNotificationTargetHref({ targetType: "INVENTORY", targetId: "item-1" }, "ADMIN"),
    ).toBeNull();
    expect(
      resolveNotificationTargetHref({ targetType: null, targetId: "task-1" }, "ADMIN"),
    ).toBeNull();
  });
});
