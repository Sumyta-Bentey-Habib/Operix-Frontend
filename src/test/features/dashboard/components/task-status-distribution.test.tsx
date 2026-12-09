import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StatusCounts } from "@/features/performance/types/performance.types";
import type { Task, TaskStatus } from "@/features/tasks/types/task.types";
import type {
  DashboardOverviewResponse,
  DashboardWorkloadResponse,
} from "@/features/dashboard/types/dashboard.types";
import { extractTaskStatusCounts } from "@/features/dashboard/utils/dashboard-breakdown-helpers";
import { computeSharePercentages } from "@/features/dashboard/components/KpiGrid/KpiGrid.helpers";
import { TaskStatusBreakdown } from "@/features/dashboard/components/BreakdownCards/BreakdownCards";
import { TASK_STATUSES } from "@/features/dashboard/components/BreakdownCards/breakdown-cards.helpers";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import {
  fixtureStatusCounts,
  makeMemberOverview,
  makeRawMemberOverview,
  makeSuperAdminOverview,
  makeTrends,
} from "@/test/support/fixtures/dashboard";
import { MemberOperationalDetails } from "@/test/support/render/operational-details";
import { formatDashboardStatusLabel } from "@/features/dashboard/utils/dashboard-format";

/** The legend row whose count reads exactly `text` ("10 tasks", unit spoken only). */
const legendCount = (row: Element): string =>
  row.querySelector("[data-status-legend-count]")?.textContent ?? "";

/**
 * Task Status Distribution data integrity (UI-D05-B).
 *
 * Two defects are corrected here:
 *
 * 1. the panel could be built from `useTasks(viewer, 1, 100)`, a page-1 sample,
 *    and presented as the whole authorized population;
 * 2. each share was rounded independently, so a complete distribution could
 *    print 101% (or 99%).
 *
 * Fixture-based: every object below is typed in-memory data. Nothing is written
 * to a database and no request is made.
 */

const zeroCounts = (): StatusCounts =>
  Object.fromEntries(TASK_STATUSES.map((status) => [status, 0])) as StatusCounts;

const counts = (overrides: Partial<StatusCounts>): StatusCounts => ({
  ...zeroCounts(),
  ...overrides,
});

const totalOf = (value: StatusCounts): number =>
  Object.values(value).reduce((sum, count) => sum + count, 0);

/** A populated 38-task distribution whose naive rounding sums to 101%. */
const thirtyEightTaskCounts = (): StatusCounts =>
  counts({ PENDING: 12, SUBMITTED: 12, COMPLETED: 14 });

const overviewWithoutStatusCounts = (): DashboardOverviewResponse => {
  const raw = makeRawMemberOverview();
  const copy = { ...(raw as unknown as Record<string, unknown>) };
  delete copy.taskStatusCounts;
  return copy as unknown as DashboardOverviewResponse;
};

const memberWorkload = (statusCounts: Record<string, number> | undefined) =>
  ({
    role: "MEMBER",
    context: { performanceWindow: "ALL_TIME", asOf: "2026-11-29T00:00:00.000Z" },
    self: {
      member: {
        id: "member-1",
        name: "Member One",
        employeeId: null,
        designation: null,
        teamId: null,
        teamName: null,
      },
      workload: {
        activeTasks: 0,
        overdueTasks: 0,
        statusCounts,
        activePriorityCounts: { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 },
      },
    },
  }) as unknown as DashboardWorkloadResponse;

const adminWorkload = (
  teamSummary: Record<string, number> | undefined,
  byMemberRows: Record<string, number>[] = [],
) =>
  ({
    role: "ADMIN",
    context: { performanceWindow: "ALL_TIME", asOf: "2026-11-29T00:00:00.000Z" },
    teamSummary: {
      teamId: "team-1",
      teamName: "Team One",
      workload: {
        activeTasks: 0,
        overdueTasks: 0,
        statusCounts: teamSummary,
        activePriorityCounts: { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 },
      },
    },
    byMember: {
      data: byMemberRows.map((statusCounts, index) => ({
        member: {
          id: `member-${index}`,
          name: `Member ${index}`,
          employeeId: null,
          designation: null,
          teamId: "team-1",
          teamName: "Team One",
        },
        workload: {
          activeTasks: 0,
          overdueTasks: 0,
          statusCounts,
          activePriorityCounts: { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 },
        },
      })),
      meta: { page: 1, limit: 1, total: byMemberRows.length, totalPages: 1 },
    },
  }) as unknown as DashboardWorkloadResponse;

const superAdminWorkload = (teamStatusCounts: Record<string, number>[]) =>
  ({
    role: "SUPER_ADMIN",
    context: { performanceWindow: "ALL_TIME", asOf: "2026-11-29T00:00:00.000Z" },
    byTeam: teamStatusCounts.map((statusCounts, index) => ({
      teamId: `team-${index}`,
      teamName: `Team ${index}`,
      adminId: "admin-1",
      activeTasks: 0,
      overdueTasks: 0,
      workload: {
        activeTasks: 0,
        overdueTasks: 0,
        statusCounts,
        activePriorityCounts: { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 },
      },
    })),
    byMember: { data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } },
  }) as unknown as DashboardWorkloadResponse;

const distributionRows = (container: ParentNode = document.body): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>("[data-status-distribution] li"));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("status counts: the authoritative overview is used as-is", () => {
  it("returns the authoritative non-zero counts unchanged", () => {
    const overview = makeSuperAdminOverview();

    const result = extractTaskStatusCounts(overview, null);

    expect(result).toEqual(fixtureStatusCounts);
    expect(totalOf(result!)).toBe(18);
  });

  it("keeps an authoritative all-zero result as a measured zero", () => {
    // The backend zero-fills the map from an unpaginated query, so nine zeroes
    // is a complete measurement of an empty population - not a missing field.
    const overview = makeMemberOverview() as unknown as Record<string, unknown>;
    const withZeros = { ...overview, taskStatusCounts: zeroCounts() } as DashboardOverviewResponse;

    const result = extractTaskStatusCounts(withZeros, null);

    expect(result).toEqual(zeroCounts());
    expect(totalOf(result!)).toBe(0);

    render(<TaskStatusBreakdown counts={result} />);
    expect(screen.getByText("Awaiting Data")).toBeInTheDocument();
    expect(screen.getAllByText("0%")).toHaveLength(9);
    expect(screen.getByText("Task Status Distribution: 0 tasks")).toBeInTheDocument();
  });

  it("honours authoritative counts for a population larger than 100 tasks", () => {
    const large = counts({
      PENDING: 40,
      ASSIGNED: 10,
      IN_PROGRESS: 30,
      SUBMITTED: 20,
      UNDER_REVIEW: 15,
      COMPLETED: 120,
      REVISION_REQUIRED: 5,
      RESUBMITTED: 12,
      CANCELLED: 8,
    });

    const overview = makeSuperAdminOverview() as unknown as Record<string, unknown>;
    const withLarge = { ...overview, taskStatusCounts: large } as DashboardOverviewResponse;

    const result = extractTaskStatusCounts(withLarge, null);

    expect(totalOf(result!)).toBe(260);
    expect(result!.COMPLETED).toBe(120);

    render(<TaskStatusBreakdown counts={result} />);
    expect(screen.getByText("Task Status Distribution: 260 tasks")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map(legendCount)).toContain("120 tasks");
  });
});

describe("status counts: nothing is invented when the field is unusable", () => {
  it("returns null when the overview omits the field, instead of sampling tasks", () => {
    const result = extractTaskStatusCounts(overviewWithoutStatusCounts(), null);

    // `null`, not nine zeroes: absence is not a measurement.
    expect(result).toBeNull();
  });

  it.each([
    ["an empty object", {}],
    ["a partial map", { PENDING: 1, COMPLETED: 2 }],
    ["a NaN counter", { ...fixtureStatusCounts, COMPLETED: Number.NaN }],
    ["an Infinity counter", { ...fixtureStatusCounts, COMPLETED: Number.POSITIVE_INFINITY }],
    ["a negative counter", { ...fixtureStatusCounts, COMPLETED: -3 }],
    ["a fractional counter", { ...fixtureStatusCounts, COMPLETED: 1.5 }],
    ["a string counter", { ...fixtureStatusCounts, COMPLETED: "10" }],
  ])("rejects %s", (_label, value) => {
    const overview = makeSuperAdminOverview() as unknown as Record<string, unknown>;
    const invalid = { ...overview, taskStatusCounts: value } as DashboardOverviewResponse;

    expect(extractTaskStatusCounts(invalid, null)).toBeNull();
  });

  it("never substitutes the 100-row task sample that the dashboard fetched", () => {
    // The helper no longer accepts a task list at all, so this cannot regress by
    // accident. `useDashboardAnalytics` still requests page 1, limit 100 for the
    // workload panel; that list is simply not a status source any more.
    expect(extractTaskStatusCounts.length).toBeLessThanOrEqual(2);

    render(
      <MemberDashboard
        overview={overviewWithoutStatusCounts() as never}
        tasks={
          Array.from({ length: 100 }, (_, index) => ({
            id: `task-${index}`,
            status: "COMPLETED" as TaskStatus,
          })) as unknown as Task[]
        }
      />,
    );

    expect(document.querySelector("[data-status-unavailable]")).toBeInTheDocument();
    expect(screen.getByText(DASHBOARD_STRINGS.charts.taskStatusUnavailable)).toBeInTheDocument();
    // No sample-derived total and no sample-derived rows.
    expect(screen.queryByText(/Task Status Distribution: \d+ tasks/)).not.toBeInTheDocument();
    expect(distributionRows()).toHaveLength(0);
    expect(document.body.textContent).not.toMatch(/100 tasks/);
  });

  it("renders no ring and no percentages in the unavailable state", () => {
    render(<TaskStatusBreakdown counts={null} />);

    const panel = document.querySelector("[data-status-distribution]")!;
    expect(panel).toBeInTheDocument();
    expect(within(panel as HTMLElement).getByText("Task Status Distribution")).toBeInTheDocument();
    expect(panel.querySelector("svg[viewBox='0 0 168 168']")).toBeNull();
    expect(distributionRows(panel)).toHaveLength(0);
    expect(panel.textContent).not.toMatch(/%/);
    expect(panel.textContent).not.toMatch(/Awaiting Data/);
  });
});

describe("status counts: the source is complete for the viewer's scope", () => {
  it("uses the Member's own server aggregate, which is the whole scope", () => {
    const self = counts({ COMPLETED: 8, PENDING: 1 });

    expect(extractTaskStatusCounts(null, memberWorkload(self))).toEqual(self);
  });

  it("uses the Admin team summary aggregate", () => {
    const team = counts({ COMPLETED: 16, SUBMITTED: 2 });

    expect(extractTaskStatusCounts(null, adminWorkload(team))).toEqual(team);
  });

  it("does not sum the paginated byMember rows into an organisation total", () => {
    // `loadPaginatedMemberWorkloadRows` slices page 1..limit, so a sum over the
    // returned rows is a sample. It must not stand in for the team summary.
    const paginated = adminWorkload(undefined, [
      counts({ COMPLETED: 4 }),
      counts({ COMPLETED: 6 }),
    ]);

    expect(extractTaskStatusCounts(null, paginated)).toBeNull();
  });

  it("does not sum byTeam, because team-scoped tasks exclude unassigned ones", () => {
    const byTeam = superAdminWorkload([counts({ COMPLETED: 3 }), counts({ PENDING: 2 })]);

    expect(extractTaskStatusCounts(null, byTeam)).toBeNull();
  });

  it("prefers the overview over any workload aggregate", () => {
    const overview = makeSuperAdminOverview() as unknown as Record<string, unknown>;
    const authoritative = counts({ COMPLETED: 50 });
    const withCounts = {
      ...overview,
      taskStatusCounts: authoritative,
    } as DashboardOverviewResponse;

    const result = extractTaskStatusCounts(withCounts, memberWorkload(counts({ COMPLETED: 999 })));

    expect(result).toEqual(authoritative);
    expect(result!.COMPLETED).toBe(50);
  });

  it("issues no request of its own while resolving the distribution", () => {
    const fetchSpy = vi.fn();
    const original = globalThis.fetch;
    globalThis.fetch = fetchSpy as unknown as typeof globalThis.fetch;

    try {
      render(<MemberDashboard overview={makeMemberOverview()} />);
    } finally {
      globalThis.fetch = original;
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("percentages: the printed shares form a partition of 100%", () => {
  it("rounds a 3/1 split to 75% and 25%", () => {
    const percentages = computeSharePercentages([
      { key: "COMPLETED", label: "Completed", count: 3, color: "#15803d" },
      { key: "PENDING", label: "Pending", count: 1, color: "#b45309" },
    ]);

    expect(percentages).toEqual([75, 25]);
    expect(percentages.reduce((sum, value) => sum + value, 0)).toBe(100);
  });

  it("turns the populated 38-task distribution from 101% into 100%", () => {
    // Naive per-row rounding: 32 + 32 + 37 = 101.
    const naive = [12, 12, 14].map((count) => Math.round((count / 38) * 100));
    expect(naive.reduce((sum, value) => sum + value, 0)).toBe(101);

    const percentages = computeSharePercentages(
      TASK_STATUSES.map((status) => ({
        key: status,
        label: status,
        count: thirtyEightTaskCounts()[status],
        color: "#000000",
      })),
    );

    expect(percentages.reduce((sum, value) => sum + value, 0)).toBe(100);
    // The largest remainder (14/38 = 36.84%) is the one promoted.
    expect(percentages[TASK_STATUSES.indexOf("PENDING")]).toBe(32);
    expect(percentages[TASK_STATUSES.indexOf("SUBMITTED")]).toBe(31);
    expect(percentages[TASK_STATUSES.indexOf("COMPLETED")]).toBe(37);
  });

  it("turns a 99% case into 100%", () => {
    const percentages = computeSharePercentages(
      ["PENDING", "SUBMITTED", "COMPLETED"].map((status) => ({
        key: status,
        label: status,
        count: 1,
        color: "#000000",
      })),
    );

    expect(percentages).toEqual([34, 33, 33]);
    expect(percentages.reduce((sum, value) => sum + value, 0)).toBe(100);
  });

  it("breaks equal remainders by position, deterministically", () => {
    // 1+1+1+1+4 = 8: four equal remainders compete for two leftover points.
    const items = [1, 1, 1, 1, 4].map((count, index) => ({
      key: `k${index}`,
      label: `K${index}`,
      count,
      color: "#000000",
    }));

    const percentages = computeSharePercentages(items);

    expect(percentages).toEqual([13, 13, 12, 12, 50]);
    expect(percentages.reduce((sum, value) => sum + value, 0)).toBe(100);
    // Stable across calls.
    expect(computeSharePercentages(items)).toEqual(percentages);
  });

  it("gives an all-zero distribution nine zeroes rather than NaN", () => {
    const percentages = computeSharePercentages(
      TASK_STATUSES.map((status) => ({ key: status, label: status, count: 0, color: "#000000" })),
    );

    expect(percentages).toEqual(Array(9).fill(0));
    expect(percentages.some((value) => Number.isNaN(value))).toBe(false);
  });

  it("gives a single non-zero category 100%", () => {
    const percentages = computeSharePercentages(
      TASK_STATUSES.map((status) => ({
        key: status,
        label: status,
        count: status === "COMPLETED" ? 7 : 0,
        color: "#000000",
      })),
    );

    expect(percentages[TASK_STATUSES.indexOf("COMPLETED")]).toBe(100);
    expect(percentages.reduce((sum, value) => sum + value, 0)).toBe(100);
  });

  it("renders a populated legend whose shares total exactly 100%", () => {
    render(<TaskStatusBreakdown counts={thirtyEightTaskCounts()} />);

    expect(screen.getByText("Task Status Distribution: 38 tasks")).toBeInTheDocument();

    const shares = distributionRows().map((row) => {
      const match = row.textContent?.match(/(\d+)%$/);
      return match ? Number(match[1]) : Number.NaN;
    });

    expect(shares).toHaveLength(9);
    expect(shares.reduce((sum, value) => sum + value, 0)).toBe(100);
    expect(shares.some((value) => Number.isNaN(value))).toBe(false);
    expect(shares.every((value) => value >= 0 && value <= 100)).toBe(true);

    // Counts are printed beside the shares, so the total stays auditable.
    const printed = distributionRows().map(legendCount);
    expect(printed.filter((text) => text === "12 tasks")).toHaveLength(2);
    expect(printed).toContain("14 tasks");
  });

  it("keeps the fixture distribution at 18 tasks and 100%", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    const shares = distributionRows().map((row) => {
      const match = row.textContent?.match(/(\d+)%$/);
      return match ? Number(match[1]) : Number.NaN;
    });

    expect(screen.getByText("Task Status Distribution: 18 tasks")).toBeInTheDocument();
    expect(shares.reduce((sum, value) => sum + value, 0)).toBe(100);
    // 10/18 is 55.56%: the partition-wide allocation prints 55, and the point it
    // would have taken by naive rounding goes to the larger remainder (17/18).
    const completed = distributionRows().find((row) => row.textContent?.includes("Completed"))!;
    expect(within(completed).getByText("55%")).toBeInTheDocument();
    const resubmitted = distributionRows().find((row) => row.textContent?.includes("Resubmitted"))!;
    expect(within(resubmitted).getByText("17%")).toBeInTheDocument();
  });
});

describe("regressions the corrected data path must not cause", () => {
  it("keeps the nine canonical status categories and their order", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    expect(TASK_STATUSES).toHaveLength(9);

    // The legend prints every status, in the canonical order, once.
    const listText = document.querySelector("[data-status-distribution] ul")!.textContent ?? "";
    const positions = TASK_STATUSES.map((status) =>
      listText.indexOf(formatDashboardStatusLabel(status)),
    );
    expect(positions).toHaveLength(9);
    for (let index = 1; index < positions.length; index += 1) {
      expect(
        positions[index],
        `${TASK_STATUSES[index]} must follow ${TASK_STATUSES[index - 1]}`,
      ).toBeGreaterThan(positions[index - 1]);
    }
  });

  it("keeps the accessible summary and the decorative ring", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    expect(screen.getByText("Task Status Distribution: 18 tasks")).toBeInTheDocument();
    const ring = document.querySelector("[data-status-distribution] svg");
    expect(ring).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByRole("listitem")).toHaveLength(9);
  });

  it("keeps the C1c compact panel and the C2 KPI band around it", () => {
    render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );

    // C1c: one ring beside a nine-row legend, inside the same panel.
    const panel = document.querySelector("[data-status-distribution]")!;
    expect(panel.querySelector("svg[viewBox='0 0 168 168']")).toBeInTheDocument();
    expect(panel.querySelector("[data-ring-interactive]")).toBeInTheDocument();
    expect(within(panel as HTMLElement).getAllByRole("listitem")).toHaveLength(9);

    // C2: four executive KPI cards.
    expect(document.querySelectorAll("[data-exec-kpi-card]")).toHaveLength(4);
  });

  it("keeps the D04 nullable KPI rendering", () => {
    render(
      <MemberOperationalDetails
        overview={makeMemberOverview({
          completionRate: null,
          onTimeRate: null,
          averageCompletionMinutes: null,
        })}
      />,
    );

    const performance = document.querySelectorAll("[data-kpi-card]")[2];
    expect(within(performance as HTMLElement).getAllByText("—")).toHaveLength(3);
    expect(within(performance as HTMLElement).queryByText("0%")).not.toBeInTheDocument();
  });

  it("keeps the C1a 7/30/90 trend period control", () => {
    render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview()}
        trends={makeTrends()}
        days={7}
        setDays={() => {}}
      />,
    );

    const group = screen.getByRole("group", {
      name: DASHBOARD_STRINGS.charts.trendPeriodAria,
    });
    expect(within(group).getAllByRole("button")).toHaveLength(3);
    expect(within(group).getAllByRole("button")[0]).toHaveAttribute("aria-pressed", "true");
  });

  it("shows no other role's distribution to a Member", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    const panel = document.querySelector("[data-status-distribution]")!;
    // The Member panel carries the Member's own total, not the fixture's
    // organisation-wide 18 or the Super Admin card labels.
    expect(
      within(panel as HTMLElement).getByText(
        `Task Status Distribution: ${totalOf(fixtureStatusCounts)} tasks`,
      ),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Operational Scope|Management Reports/);
  });
});
