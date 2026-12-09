import { describe, expect, it } from "vitest";
import {
  buildDonutArcs,
  buildKpiOverviewRows,
  buildMemberStatCards,
  buildPriorityRows,
  buildStatusDistribution,
  buildTrendGeometry,
  formatPercent,
  ratio,
} from "@/features/performance/components/MemberKpiDashboard/member-kpi-metrics";
import type {
  PerformanceMetrics,
  StatusCounts,
  WorkloadMetrics,
} from "@/features/performance/types/performance.types";

const EMPTY_STATUS: StatusCounts = {
  PENDING: 0,
  ASSIGNED: 0,
  IN_PROGRESS: 0,
  SUBMITTED: 0,
  UNDER_REVIEW: 0,
  COMPLETED: 0,
  REVISION_REQUIRED: 0,
  RESUBMITTED: 0,
  CANCELLED: 0,
};

const performance: PerformanceMetrics = {
  totalTasks: 102,
  eligibleTasks: 102,
  completedTasks: 94,
  cancelledTasks: 0,
  completionRate: 92.16,
  onTimeCompleted: 91,
  lateCompleted: 4,
  completedWithDeadline: 95,
  completedWithoutDeadline: 7,
  onTimeRate: 95.79,
  revisionCount: 2,
  tasksWithRevision: 2,
  averageCompletionMinutes: 2304,
  completionTimeSampleCount: 94,
};

const workload: WorkloadMetrics = {
  activeTasks: 12,
  overdueTasks: 1,
  statusCounts: {
    PENDING: 2,
    ASSIGNED: 1,
    IN_PROGRESS: 3,
    SUBMITTED: 1,
    UNDER_REVIEW: 2,
    COMPLETED: 94,
    REVISION_REQUIRED: 1,
    RESUBMITTED: 1,
    CANCELLED: 2,
  },
  activePriorityCounts: { LOW: 3, MEDIUM: 5, HIGH: 3, URGENT: 1 },
};

describe("member KPI formatting", () => {
  it("prints an absence marker for an unmeasurable rate and a real zero as 0%", () => {
    expect(formatPercent(null)).toBe("—");
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(92.16)).toBe("92%");
    expect(formatPercent(95.79)).toBe("96%");
  });

  it("returns null instead of dividing by zero", () => {
    expect(ratio(0, 0)).toBeNull();
    expect(ratio(1, 2)).toBe(50);
    expect(ratio(1, 3)).toBe(33.33);
  });
});

describe("member stat cards", () => {
  it("maps the authorized snapshot onto the four reference slots", () => {
    const cards = buildMemberStatCards(performance, workload, "All Time");

    expect(cards.map((card) => card.label)).toEqual([
      "KPI Achievement",
      "Tasks Completed",
      "On-Time Rate",
      "Overdue Tasks",
    ]);
    expect(cards[0].value).toBe("92%");
    expect(cards[0].chip).toBe("All Time");
    expect(cards[1].value).toBe("94");
    expect(cards[1].suffix).toBe("/ 102");
    expect(cards[2].value).toBe("96%");
    expect(cards[3].value).toBe("1");
    expect(cards[3].suffix).toBe("/ 12 active");
  });

  it("does not turn an unmeasurable rate into a zero", () => {
    const cards = buildMemberStatCards(
      { ...performance, completionRate: null, onTimeRate: null },
      workload,
      "All Time",
    );

    expect(cards[0].value).toBe("—");
    expect(cards[2].value).toBe("—");
    expect(cards[0].description).toContain("not measurable");
    expect(cards[2].description).toContain("not measurable");
  });

  it("keeps a measured zero as 0", () => {
    const cards = buildMemberStatCards(
      {
        ...performance,
        completedTasks: 0,
        completionRate: 0,
        onTimeCompleted: 0,
        completedWithDeadline: 0,
        onTimeRate: 0,
      },
      { ...workload, overdueTasks: 0 },
      "All Time",
    );

    expect(cards[0].value).toBe("0%");
    expect(cards[1].value).toBe("0");
    expect(cards[2].value).toBe("0%");
    expect(cards[3].value).toBe("0");
  });
});

describe("KPI overview rows", () => {
  it("carries a precise denominator per row", () => {
    const rows = buildKpiOverviewRows(performance, workload);

    expect(rows.map((row) => row.label)).toEqual([
      "Task Completion",
      "On-Time Delivery",
      "Revision Rate",
      "Overdue Share",
    ]);
    expect(rows[0].detail).toBe("94 / 102 tasks");
    expect(rows[0].chip).toBe("92%");
    expect(rows[1].detail).toBe("91 / 95 tasks");
    expect(rows[2].detail).toBe("2 of 102 tasks");
    expect(rows[2].chip).toBe("2%");
    expect(rows[3].detail).toBe("1 of 12 active");
    expect(rows[3].chip).toBe("8%");
  });

  it("leaves the share empty when there is no denominator", () => {
    const rows = buildKpiOverviewRows(
      { ...performance, completionRate: null },
      { ...workload, activeTasks: 0, overdueTasks: 0 },
    );

    expect(rows[0].share).toBeNull();
    expect(rows[0].chip).toBe("—");
    expect(rows[3].share).toBeNull();
    expect(rows[3].chip).toBe("—");
  });
});

describe("status distribution", () => {
  it("groups the nine canonical statuses into the four legend rows", () => {
    const distribution = buildStatusDistribution(workload.statusCounts);

    expect(distribution.total).toBe(107);
    expect(distribution.segments.map((segment) => segment.label)).toEqual([
      "Completed",
      "In Progress",
      "Under Review",
      "Others",
    ]);
    expect(distribution.segments.map((segment) => segment.count)).toEqual([94, 3, 4, 6]);
    expect(distribution.segments[0].share).toBe(87.85);
  });

  it("reports zero shares for an empty population without NaN", () => {
    const distribution = buildStatusDistribution(EMPTY_STATUS);

    expect(distribution.total).toBe(0);
    expect(distribution.segments.every((segment) => segment.share === 0)).toBe(true);
  });
});

describe("priority rows", () => {
  it("orders urgent first and shares against active tasks", () => {
    const rows = buildPriorityRows(workload.activePriorityCounts, 12);

    expect(rows.map((row) => row.label)).toEqual(["Urgent", "High", "Medium", "Low"]);
    expect(rows.map((row) => row.count)).toEqual([1, 3, 5, 3]);
    expect(rows[0].share).toBe(8.33);
    expect(rows[1].share).toBe(25);
  });

  it("reports an absent share when there is no active work", () => {
    const rows = buildPriorityRows({}, 0);

    expect(rows.every((row) => row.share === null)).toBe(true);
    expect(rows.every((row) => row.count === 0)).toBe(true);
  });
});

describe("trend geometry", () => {
  const points = Array.from({ length: 30 }, (_, index) => ({
    date: `2026-11-${String(index + 1).padStart(2, "0")}`,
    completedTasks: index % 9,
  }));

  it("ticks a count axis on whole tasks", () => {
    const geometry = buildTrendGeometry(points, 640, 196);

    expect(geometry.max).toBe(8);
    expect(geometry.yTicks.map((tick) => tick.label)).toEqual(["0", "2", "4", "6", "8"]);
    expect(geometry.hasData).toBe(true);
    expect(geometry.points).toHaveLength(30);
    expect(geometry.line.startsWith("M")).toBe(true);
    expect(geometry.area.endsWith("Z")).toBe(true);
    expect(geometry.total).toBe(points.reduce((sum, point) => sum + point.completedTasks, 0));
  });

  it("keeps every point inside the plot area", () => {
    const geometry = buildTrendGeometry(points, 640, 196);

    for (const point of geometry.points) {
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeLessThanOrEqual(196);
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThanOrEqual(640);
    }
  });

  it("reports no data for an all-zero window without inventing a peak", () => {
    const geometry = buildTrendGeometry(
      points.map((point) => ({ ...point, completedTasks: 0 })),
      640,
      196,
    );

    expect(geometry.hasData).toBe(false);
    expect(geometry.total).toBe(0);
    expect(geometry.max).toBe(4);
  });

  it("centres a single point instead of dividing by zero", () => {
    const geometry = buildTrendGeometry([{ date: "2026-11-20", completedTasks: 3 }], 640, 196);

    expect(geometry.points).toHaveLength(1);
    expect(Number.isFinite(geometry.points[0].x)).toBe(true);
    expect(geometry.line).toContain("M");
  });
});

describe("donut arcs", () => {
  it("accumulates offsets so segments follow each other", () => {
    const circumference = 100;
    const arcs = buildDonutArcs(
      [
        { key: "a", share: 50, tone: "brand" },
        { key: "b", share: 25, tone: "caution" },
        { key: "c", share: 0, tone: "neutral" },
      ],
      circumference,
    );

    expect(arcs[0].dashArray).toBe("50 50");
    expect(arcs[0].dashOffset === 0).toBe(true);
    expect(arcs[1].dashArray).toBe("25 75");
    expect(arcs[1].dashOffset).toBe(-50);
    expect(arcs[2].dashArray).toBe("0 100");
    expect(arcs[2].dashOffset).toBe(-75);
  });
});
