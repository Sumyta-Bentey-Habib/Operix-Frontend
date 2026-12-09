import { describe, expect, it } from "vitest";
import type { KpiWorkspace } from "@/features/performance/api/kpi-workspace.api";
import type { MemberPerformanceSummary } from "@/features/performance/types/performance.types";
import {
  buildMonthlyAttainment,
  buildTeamMemberRows,
  buildTeamObjectiveRows,
  buildTeamTargetRows,
  formatPeriodLabel,
  initialsOf,
  summariseTargets,
} from "@/features/performance/components/TeamKpiDashboard/team-kpi-metrics";

const team = { id: "team-1", name: "Operations" };

const targets: KpiWorkspace["targets"] = [
  {
    id: "target-count",
    team,
    metric: "COMPLETED_TASKS",
    target: 200,
    actual: 178,
    variance: -22,
    attainment: 89,
    met: false,
  },
  {
    id: "target-rate",
    team,
    metric: "ON_TIME_COMPLETION_RATE",
    target: 90,
    actual: 95.555,
    variance: 5.555,
    attainment: 106.17,
    met: true,
  },
  {
    id: "target-unmeasured",
    team,
    metric: "ON_TIME_COMPLETION_RATE",
    target: 85,
    actual: null,
    variance: null,
    attainment: null,
    met: null,
  },
];

const counts = (completed: number, eligible: number, rate: number | null) => ({
  totalTasks: eligible,
  eligibleTasks: eligible,
  completedTasks: completed,
  cancelledTasks: 0,
  completionRate: rate,
  onTimeCompleted: 0,
  lateCompleted: 0,
  completedWithDeadline: 0,
  completedWithoutDeadline: 0,
  onTimeRate: null,
  revisionCount: 0,
  tasksWithRevision: 0,
  averageCompletionMinutes: null,
  completionTimeSampleCount: 0,
});

const summary = (
  id: string,
  name: string,
  completed: number,
  eligible: number,
  rate: number | null,
): MemberPerformanceSummary => ({
  member: {
    id,
    name,
    employeeId: `EMP-${id}`,
    designation: "Executive",
    status: "ACTIVE",
    teamId: "team-1",
    teamName: "Operations",
  },
  performance: counts(completed, eligible, rate),
  workload: {
    activeTasks: 1,
    overdueTasks: 0,
    statusCounts: {
      PENDING: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 1,
      SUBMITTED: 0,
      UNDER_REVIEW: 0,
      COMPLETED: completed,
      REVISION_REQUIRED: 0,
      RESUBMITTED: 0,
      CANCELLED: 0,
    },
    activePriorityCounts: { LOW: 0, MEDIUM: 1, HIGH: 0, URGENT: 0 },
  },
});

describe("team KPI metrics", () => {
  it("formats count and rate targets without inventing an attainment", () => {
    const rows = buildTeamTargetRows(targets);

    expect(rows[0]).toMatchObject({
      label: "Completed Tasks",
      target: "200",
      actual: "178",
      variance: "-22",
      attainment: "89%",
      share: 89,
      met: false,
      tone: "critical",
    });
    expect(rows[1]).toMatchObject({
      label: "On-Time Completion",
      target: "90%",
      actual: "95.56%",
      variance: "+5.56 pp",
      attainment: "106.2%",
      // The bar cannot exceed 100 even when attainment does.
      share: 100,
      met: true,
      tone: "positive",
    });
    expect(rows[2]).toMatchObject({
      actual: "—",
      variance: "—",
      attainment: "—",
      share: null,
      met: null,
      tone: "neutral",
    });
    expect(rows[2].description).toContain("no measurable result yet");
  });

  it("keeps an unconfigured month distinguishable from a zero-attainment month", () => {
    const bars = buildMonthlyAttainment([
      { period: "2026-11", configured: 2, measurable: 2, met: 2, percent: 100 },
      { period: "2026-12", configured: 2, measurable: 2, met: 0, percent: 0 },
      { period: "2027-01", configured: 2, measurable: 0, met: 0, percent: null },
    ]);

    expect(bars[0]).toMatchObject({ label: "Nov", percent: 100, height: 100 });
    expect(bars[1]).toMatchObject({ label: "Dec", percent: 0, height: 0 });
    expect(bars[2]).toMatchObject({ label: "Jan", percent: null, height: 0 });
    expect(bars[2].description).toContain("none measurable yet");
  });

  it("maps linked objective progress without recomputing it", () => {
    const rows = buildTeamObjectiveRows([
      { id: "o1", title: "Clear backlog", team, eligible: 46, completed: 38, progress: 82.61 },
      { id: "o2", title: "Empty", team, eligible: 0, completed: 0, progress: null },
    ]);

    expect(rows[0]).toMatchObject({ share: 82.61, progress: 82.61 });
    expect(rows[0].description).toContain("38 of 46");
    expect(rows[1]).toMatchObject({ share: null, progress: null });
  });

  it("orders the complete membership by completed tasks, then name", () => {
    const rows = buildTeamMemberRows([
      summary("u1", "Zara Ali", 10, 20, 50),
      summary("u2", "Arnab Dey", 30, 34, 88.24),
      summary("u3", "Meera Iyer", 10, 12, null),
    ]);

    expect(rows.map((row) => row.name)).toEqual(["Arnab Dey", "Meera Iyer", "Zara Ali"]);
    expect(rows[0]).toMatchObject({ initials: "AD", share: 88.24, completionRate: 88.24 });
    expect(rows[1]).toMatchObject({ share: null, completionRate: null });
    expect(rows[1].description).toContain("no eligible tasks yet");
  });

  it("summarises configured, measurable and met targets separately", () => {
    expect(summariseTargets({ targets } as KpiWorkspace)).toEqual({
      configured: 3,
      measurable: 2,
      met: 1,
      percent: 50,
    });
    expect(summariseTargets(null)).toBeNull();
  });

  it("labels periods in UTC so a month never shifts", () => {
    expect(formatPeriodLabel("2026-12")).toBe("Dec 2026");
    expect(formatPeriodLabel("2026-01")).toBe("Jan 2026");
    expect(formatPeriodLabel("not-a-period")).toBe("not-a-period");
  });

  it("derives initials without inventing a name", () => {
    expect(initialsOf("Operations Team")).toBe("OT");
    expect(initialsOf("Operations")).toBe("OP");
    expect(initialsOf("   ")).toBe("—");
  });
});
