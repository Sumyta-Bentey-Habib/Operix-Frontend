import { describe, expect, it } from "vitest";
import type { OperixViewer } from "@/types/auth";
import type {
  AdminDashboardOverview,
  DashboardOverviewResponse,
  MemberDashboardOverview,
  SuperAdminDashboardOverview,
} from "@/features/dashboard/types/dashboard.types";
import { normalizeDashboardOverview } from "@/features/dashboard/utils/overview-normalizer";
import {
  makeRawAdminOverview,
  makeRawMemberOverview,
  makeRawSuperAdminOverview,
} from "@/test/support/fixtures/dashboard";

/**
 * Nullable KPI data integrity (UI-D04-B1).
 *
 * The backend returns `null` for a supported rate/duration that has no valid
 * denominator. The normalizer must preserve that, because the Dashboard turns it
 * into `—`. A measured `0` must survive as `0`.
 */

const adminViewer: OperixViewer = {
  userId: "admin-1",
  role: "ADMIN",
  status: "ACTIVE",
  scope: { type: "ADMIN", teamIds: ["team-1", "team-2"] },
};

const asSuperAdmin = (result: DashboardOverviewResponse | null) =>
  result as SuperAdminDashboardOverview;

const asAdmin = (result: DashboardOverviewResponse | null) => result as AdminDashboardOverview;

const asMember = (result: DashboardOverviewResponse | null) => result as MemberDashboardOverview;

describe("normalizeDashboardOverview - SUPER_ADMIN nullable metrics", () => {
  it("preserves a null completionRate as not computable", () => {
    const normalized = asSuperAdmin(
      normalizeDashboardOverview(makeRawSuperAdminOverview({ completionRate: null })),
    );

    expect(normalized.kpis.completionRate).toBeNull();
  });

  it("preserves a measured zero completionRate as zero", () => {
    const normalized = asSuperAdmin(
      normalizeDashboardOverview(makeRawSuperAdminOverview({ completionRate: 0 })),
    );

    expect(normalized.kpis.completionRate).toBe(0);
    expect(normalized.kpis.completionRate).not.toBeNull();
  });

  it("preserves a positive completionRate unchanged", () => {
    const normalized = asSuperAdmin(
      normalizeDashboardOverview(makeRawSuperAdminOverview({ completionRate: 47.25 })),
    );

    expect(normalized.kpis.completionRate).toBe(47.25);
  });

  it("records the absent team count and due-soon count as null, not zero", () => {
    const normalized = asSuperAdmin(normalizeDashboardOverview(makeRawSuperAdminOverview()));

    // The Super Admin contract has no `totalTeams` or `dueSoonTasks` key at all.
    expect(normalized.kpis.totalTeams).toBeNull();
    expect(normalized.kpis.dueSoonTasks).toBeNull();
  });

  it("records the absent on-time rate and average duration as null", () => {
    const normalized = asSuperAdmin(normalizeDashboardOverview(makeRawSuperAdminOverview()));

    expect(normalized.kpis.onTimeRate).toBeNull();
    expect(normalized.kpis.averageCompletionMinutes).toBeNull();
  });

  it("never converts invalid rate data into a plausible zero", () => {
    const normalized = asSuperAdmin(
      normalizeDashboardOverview(
        makeRawSuperAdminOverview({ completionRate: Number.NaN as unknown as number }),
      ),
    );

    expect(normalized.kpis.completionRate).toBeNull();
    expect(Number.isNaN(normalized.kpis.completionRate)).toBe(false);
  });
});

describe("normalizeDashboardOverview - ADMIN nullable metrics", () => {
  it("maps a null scopedCompletionRate to not computable", () => {
    const normalized = asAdmin(
      normalizeDashboardOverview(makeRawAdminOverview({ scopedCompletionRate: null })),
    );

    expect(normalized.kpis.completionRate).toBeNull();
  });

  it("maps a measured zero scopedCompletionRate to zero", () => {
    const normalized = asAdmin(
      normalizeDashboardOverview(makeRawAdminOverview({ scopedCompletionRate: 0 })),
    );

    expect(normalized.kpis.completionRate).toBe(0);
  });

  it("keeps the Admin-only nullable metrics null because the contract omits them", () => {
    const normalized = asAdmin(normalizeDashboardOverview(makeRawAdminOverview()));

    expect(normalized.kpis.onTimeRate).toBeNull();
    expect(normalized.kpis.averageCompletionMinutes).toBeNull();
  });

  it("still resolves the backend field names the frontend renames", () => {
    const normalized = asAdmin(normalizeDashboardOverview(makeRawAdminOverview()));

    expect(normalized.kpis.totalTasks).toBe(40);
    expect(normalized.kpis.activeTasks).toBe(22);
    expect(normalized.kpis.taskReviewQueue).toBe(5);
    expect(normalized.kpis.scopedMembers).toBe(8);
    expect(normalized.kpis.dueSoonTasks).toBe(4);
  });

  it("keeps deriving the scoped team count from the authorized viewer scope", () => {
    const normalized = asAdmin(normalizeDashboardOverview(makeRawAdminOverview(), adminViewer));

    expect(normalized.kpis.scopedTeams).toBe(2);
  });
});

describe("normalizeDashboardOverview - MEMBER nullable metrics", () => {
  it("preserves null completionRate, onTimeRate and averageCompletionMinutes", () => {
    const normalized = asMember(
      normalizeDashboardOverview(
        makeRawMemberOverview({
          completionRate: null,
          onTimeRate: null,
          averageCompletionMinutes: null,
        }),
      ),
    );

    expect(normalized.kpis.completionRate).toBeNull();
    expect(normalized.kpis.onTimeRate).toBeNull();
    expect(normalized.kpis.averageCompletionMinutes).toBeNull();
  });

  it("preserves measured zeroes for all three nullable Member metrics", () => {
    const normalized = asMember(
      normalizeDashboardOverview(
        makeRawMemberOverview({
          completionRate: 0,
          onTimeRate: 0,
          averageCompletionMinutes: 0,
        }),
      ),
    );

    expect(normalized.kpis.completionRate).toBe(0);
    expect(normalized.kpis.onTimeRate).toBe(0);
    expect(normalized.kpis.averageCompletionMinutes).toBe(0);
  });

  it("preserves positive Member values unchanged", () => {
    const normalized = asMember(normalizeDashboardOverview(makeRawMemberOverview()));

    expect(normalized.kpis.completionRate).toBe(66.67);
    expect(normalized.kpis.onTimeRate).toBe(87.5);
    expect(normalized.kpis.averageCompletionMinutes).toBe(95);
  });

  it("derives the counters the Member contract omits", () => {
    const normalized = asMember(normalizeDashboardOverview(makeRawMemberOverview()));

    expect(normalized.kpis.myCompletedTasks).toBe(8);
    expect(normalized.kpis.myTotalTasks).toBe(12); // 4 active + 8 completed
    expect(normalized.kpis.myOverdueTasks).toBe(1);
    expect(normalized.kpis.myDueSoonTasks).toBe(2);
    expect(normalized.kpis.myRevisionRequiredTasks).toBe(1);
  });

  it("is idempotent, because MemberDashboard normalizes again", () => {
    const once = normalizeDashboardOverview(
      makeRawMemberOverview({
        completionRate: null,
        onTimeRate: 0,
        averageCompletionMinutes: null,
      }),
    );
    const twice = normalizeDashboardOverview(once);

    const first = asMember(once);
    const second = asMember(twice);

    expect(second.kpis.completionRate).toBeNull();
    expect(second.kpis.onTimeRate).toBe(0);
    expect(second.kpis.averageCompletionMinutes).toBeNull();
    expect(second.kpis).toEqual(first.kpis);
  });
});

describe("normalizeDashboardOverview - general contract", () => {
  it("returns null when the payload is null", () => {
    expect(normalizeDashboardOverview(null)).toBeNull();
    expect(normalizeDashboardOverview(undefined)).toBeNull();
  });

  it("keeps every legitimate zero counter a number", () => {
    const normalized = asSuperAdmin(
      normalizeDashboardOverview(
        makeRawSuperAdminOverview({
          totalAdmins: 0,
          totalMembers: 0,
          totalTasks: 0,
          activeTasks: 0,
          completedTasks: 0,
          cancelledTasks: 0,
          overdueTasks: 0,
          taskReviewQueue: 0,
          revisionRequiredTasks: 0,
          pendingManagementReports: 0,
          revisionRequiredManagementReports: 0,
          completionRate: 0,
        }),
      ),
    );

    expect(normalized.kpis.totalTasks).toBe(0);
    expect(normalized.kpis.overdueTasks).toBe(0);
    expect(normalized.kpis.completionRate).toBe(0);
    for (const value of [
      normalized.kpis.totalTasks,
      normalized.kpis.overdueTasks,
      normalized.kpis.taskReviewQueue,
      normalized.kpis.pendingManagementReports,
    ]) {
      expect(Number.isNaN(value)).toBe(false);
    }
  });
});
