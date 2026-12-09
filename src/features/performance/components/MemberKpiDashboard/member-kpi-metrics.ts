/**
 * UI-KPI-M1 - pure derivations for the Member KPI workspace.
 *
 * Every number rendered by the page is computed here from the authorized
 * `/performance/members/:memberId` snapshot (and, for the trend, from
 * `/dashboard/trends`). No function invents a value: a metric whose denominator
 * is zero returns `null` and the UI prints an absence marker instead of `0`.
 */

import type {
  PerformanceMetrics,
  StatusCounts,
  WorkloadMetrics,
} from "@/features/performance/types/performance.types";
import type { CompletionTrendPoint } from "@/features/dashboard/types/dashboard.types";
import type { MemberKpiGlyphKind } from "./member-kpi-glyphs";

export type MemberKpiTone =
  "positive" | "critical" | "caution" | "brand" | "brand-soft" | "neutral";

/* -------------------------------------------------------------------------- */
/*  Formatting                                                                */
/* -------------------------------------------------------------------------- */

/** `null` is "not measurable" and must never render as a number. */
export const formatPercent = (value: number | null): string =>
  value === null ? "—" : `${Math.round(value)}%`;

export const formatCount = (value: number): string => value.toLocaleString();

/** A 0..100 share, or `null` when the denominator is zero. */
export const ratio = (part: number, whole: number): number | null =>
  whole > 0 ? Math.round((part / whole) * 10_000) / 100 : null;

/* -------------------------------------------------------------------------- */
/*  Summary band                                                              */
/* -------------------------------------------------------------------------- */

export interface MemberStatCard {
  key: string;
  label: string;
  /** Headline value; `—` when the metric cannot be measured. */
  value: string;
  /** Muted denominator suffix, e.g. `/ 102`. */
  suffix?: string;
  glyph: MemberKpiGlyphKind;
  tone: MemberKpiTone;
  /** Optional chip under/next to the value (reference has one on card 1). */
  chip?: string;
  /** Always-precise sentence for assistive technology. */
  description: string;
}

export const buildMemberStatCards = (
  performance: PerformanceMetrics,
  workload: WorkloadMetrics,
  windowLabel: string,
): MemberStatCard[] => [
  {
    key: "achievement",
    label: "KPI Achievement",
    value: formatPercent(performance.completionRate),
    glyph: "target",
    tone: "brand",
    chip: windowLabel,
    description:
      performance.completionRate === null
        ? "KPI achievement is not measurable yet: no eligible tasks."
        : `KPI achievement ${performance.completionRate}%: ${performance.completedTasks} of ${performance.eligibleTasks} eligible tasks completed (${windowLabel.toLowerCase()}).`,
  },
  {
    key: "completed",
    label: "Tasks Completed",
    value: formatCount(performance.completedTasks),
    suffix: `/ ${formatCount(performance.eligibleTasks)}`,
    glyph: "tasks",
    tone: "positive",
    description: `${performance.completedTasks} of ${performance.eligibleTasks} eligible tasks completed.`,
  },
  {
    key: "onTime",
    label: "On-Time Rate",
    value: formatPercent(performance.onTimeRate),
    glyph: "clock",
    tone: "positive",
    description:
      performance.onTimeRate === null
        ? "On-time rate is not measurable yet: no completed task carried a deadline."
        : `On-time rate ${performance.onTimeRate}%: ${performance.onTimeCompleted} of ${performance.completedWithDeadline} deadline-carrying completions were on time.`,
  },
  {
    key: "overdue",
    label: "Overdue Tasks",
    value: formatCount(workload.overdueTasks),
    suffix: `/ ${formatCount(workload.activeTasks)} active`,
    glyph: "alert",
    tone: workload.overdueTasks > 0 ? "critical" : "positive",
    description: `${workload.overdueTasks} of ${workload.activeTasks} active tasks are overdue.`,
  },
];

/* -------------------------------------------------------------------------- */
/*  KPI overview rows                                                         */
/* -------------------------------------------------------------------------- */

export interface KpiOverviewRow {
  key: string;
  label: string;
  detail: string;
  /** Bar width as a 0..100 share; `null` renders an empty track. */
  share: number | null;
  chip: string;
  glyph: MemberKpiGlyphKind;
  tone: MemberKpiTone;
  /** Accessible description of the whole row. */
  description: string;
}

export const buildKpiOverviewRows = (
  performance: PerformanceMetrics,
  workload: WorkloadMetrics,
): KpiOverviewRow[] => {
  const revisionShare = ratio(performance.tasksWithRevision, performance.eligibleTasks);
  const overdueShare = ratio(workload.overdueTasks, workload.activeTasks);

  return [
    {
      key: "completion",
      label: "Task Completion",
      detail: `${formatCount(performance.completedTasks)} / ${formatCount(performance.eligibleTasks)} tasks`,
      share: performance.completionRate,
      chip: formatPercent(performance.completionRate),
      glyph: "target",
      tone: "positive",
      description:
        performance.completionRate === null
          ? "Task completion is not measurable: no eligible tasks."
          : `Task completion ${performance.completionRate}%: ${performance.completedTasks} of ${performance.eligibleTasks} eligible tasks.`,
    },
    {
      key: "onTime",
      label: "On-Time Delivery",
      detail: `${formatCount(performance.onTimeCompleted)} / ${formatCount(performance.completedWithDeadline)} tasks`,
      share: performance.onTimeRate,
      chip: formatPercent(performance.onTimeRate),
      glyph: "clock",
      tone: "positive",
      description:
        performance.onTimeRate === null
          ? "On-time delivery is not measurable: no completed task carried a deadline."
          : `On-time delivery ${performance.onTimeRate}%: ${performance.onTimeCompleted} of ${performance.completedWithDeadline} completions with a deadline.`,
    },
    {
      key: "revision",
      label: "Revision Rate",
      detail: `${formatCount(performance.tasksWithRevision)} of ${formatCount(performance.eligibleTasks)} tasks`,
      share: revisionShare,
      chip: formatPercent(revisionShare),
      glyph: "tasks",
      tone: "critical",
      description:
        revisionShare === null
          ? "Revision rate is not measurable: no eligible tasks."
          : `Revision rate ${revisionShare}%: ${performance.tasksWithRevision} of ${performance.eligibleTasks} eligible tasks were sent back for revision.`,
    },
    {
      key: "overdue",
      label: "Overdue Share",
      detail: `${formatCount(workload.overdueTasks)} of ${formatCount(workload.activeTasks)} active`,
      share: overdueShare,
      chip: formatPercent(overdueShare),
      glyph: "alert",
      tone: "critical",
      description:
        overdueShare === null
          ? "Overdue share is not measurable: no active tasks."
          : `Overdue share ${overdueShare}%: ${workload.overdueTasks} of ${workload.activeTasks} active tasks are past due.`,
    },
  ];
};

/* -------------------------------------------------------------------------- */
/*  Task status distribution                                                  */
/* -------------------------------------------------------------------------- */

export interface StatusSegment {
  key: string;
  label: string;
  count: number;
  /** 0..100 share of the total population. */
  share: number;
  tone: MemberKpiTone;
}

export interface StatusDistribution {
  total: number;
  segments: StatusSegment[];
}

/**
 * Groups the canonical nine statuses into the reference's four legend rows.
 *
 * "Others" is an explicitly residual bucket (not started, awaiting assignment,
 * revision required and cancelled), so no single status is mislabelled.
 */
export const buildStatusDistribution = (counts: StatusCounts): StatusDistribution => {
  const completed = counts.COMPLETED;
  const inProgress = counts.IN_PROGRESS;
  const underReview = counts.SUBMITTED + counts.UNDER_REVIEW + counts.RESUBMITTED;
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const others = total - completed - inProgress - underReview;

  const segment = (
    key: string,
    label: string,
    count: number,
    tone: MemberKpiTone,
  ): StatusSegment => ({ key, label, count, share: ratio(count, total) ?? 0, tone });

  return {
    total,
    segments: [
      segment("completed", "Completed", completed, "brand"),
      segment("inProgress", "In Progress", inProgress, "brand-soft"),
      segment("underReview", "Under Review", underReview, "caution"),
      segment("others", "Others", others, "neutral"),
    ],
  };
};

/* -------------------------------------------------------------------------- */
/*  Active workload by priority                                               */
/* -------------------------------------------------------------------------- */

export interface PriorityRow {
  key: string;
  label: string;
  count: number;
  /** 0..100 share of active tasks. */
  share: number | null;
  tone: MemberKpiTone;
}

export const buildPriorityRows = (
  counts: Record<string, number>,
  activeTasks: number,
): PriorityRow[] => {
  const order: { key: string; label: string; tone: MemberKpiTone }[] = [
    { key: "URGENT", label: "Urgent", tone: "critical" },
    { key: "HIGH", label: "High", tone: "caution" },
    { key: "MEDIUM", label: "Medium", tone: "brand" },
    { key: "LOW", label: "Low", tone: "neutral" },
  ];

  return order.map(({ key, label, tone }) => ({
    key,
    label,
    count: counts[key] ?? 0,
    share: ratio(counts[key] ?? 0, activeTasks),
    tone,
  }));
};

/* -------------------------------------------------------------------------- */
/*  Trend chart geometry                                                      */
/* -------------------------------------------------------------------------- */

export interface TrendPoint {
  x: number;
  y: number;
  value: number;
}

export interface TrendTick {
  x: number;
  y: number;
  label: string;
}

export interface TrendGeometry {
  /** Area fill path. */
  area: string;
  /** Line path. */
  line: string;
  points: TrendPoint[];
  yTicks: TrendTick[];
  xTicks: TrendTick[];
  max: number;
  total: number;
  hasData: boolean;
}

const PAD = { top: 10, right: 6, bottom: 24, left: 32 };

/**
 * A count axis must tick on whole tasks, so the step is rounded up instead of
 * snapped to 1/2/5/10 multiples (which would label a 10-task peak as
 * 0 / 3 / 5 / 8 / 10).
 */
const countAxis = (peak: number): { step: number; max: number } => {
  const step = Math.max(1, Math.ceil(peak / 4));
  return { step, max: step * 4 };
};

const monthDay = (isoDate: string): string => {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

/**
 * Projects the daily completion counts into the panel's pixel space.
 *
 * A single measured series is plotted (tasks completed per day). The reference
 * also draws a KPI-achievement line, which needs a per-day rate the backend does
 * not record; drawing a second line from a guess would be a fabricated chart.
 */
export const buildTrendGeometry = (
  points: CompletionTrendPoint[],
  width: number,
  height: number,
): TrendGeometry => {
  const safeWidth = Math.max(0, width);
  const safeHeight = Math.max(0, height);
  const innerWidth = Math.max(0, safeWidth - PAD.left - PAD.right);
  const innerHeight = Math.max(0, safeHeight - PAD.top - PAD.bottom);
  const values = points.map((point) =>
    Number.isFinite(point.completedTasks) ? point.completedTasks : 0,
  );
  const peak = values.reduce((max, value) => Math.max(max, value), 0);
  const axis = countAxis(peak);
  const max = axis.max;
  const total = values.reduce((sum, value) => sum + value, 0);
  const hasData = points.length > 0 && peak > 0;

  const xFor = (index: number): number =>
    points.length <= 1
      ? PAD.left + innerWidth / 2
      : PAD.left + (index / (points.length - 1)) * innerWidth;
  const yFor = (value: number): number => PAD.top + innerHeight - (value / max) * innerHeight;

  const projected: TrendPoint[] = values.map((value, index) => ({
    x: Math.round(xFor(index) * 100) / 100,
    y: Math.round(yFor(value) * 100) / 100,
    value,
  }));

  const line = projected.length
    ? projected.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ")
    : "";
  const baseline = Math.round((PAD.top + innerHeight) * 100) / 100;
  const area = projected.length
    ? `${line} L${projected[projected.length - 1].x} ${baseline} L${projected[0].x} ${baseline} Z`
    : "";

  const yTicks: TrendTick[] = Array.from({ length: 5 }, (_, index) => {
    const value = axis.step * index;
    return {
      x: PAD.left - 8,
      y: Math.round(yFor(value) * 100) / 100,
      label: String(value),
    };
  });

  const labelCount = Math.min(7, points.length);
  const step = labelCount > 1 ? (points.length - 1) / (labelCount - 1) : 0;
  const xTicks: TrendTick[] = labelCount
    ? Array.from({ length: labelCount }, (_, index) => {
        const pointIndex = Math.round(index * step);
        return {
          x: Math.round(xFor(pointIndex) * 100) / 100,
          y: Math.round((PAD.top + innerHeight + 16) * 100) / 100,
          label: monthDay(points[pointIndex].date),
        };
      })
    : [];

  return { area, line, points: projected, yTicks, xTicks, max, total, hasData };
};

/* -------------------------------------------------------------------------- */
/*  Donut geometry                                                            */
/* -------------------------------------------------------------------------- */

export interface DonutArc {
  key: string;
  tone: MemberKpiTone;
  /** `stroke-dasharray` for a circle of the given circumference. */
  dashArray: string;
  dashOffset: number;
}

/**
 * Converts shares into dash segments for a single circle. A zero-share segment
 * produces an empty dash so an absent status never paints a sliver.
 */
export const buildDonutArcs = (
  segments: { key: string; share: number; tone: MemberKpiTone }[],
  circumference: number,
): DonutArc[] => {
  let offset = 0;

  return segments.map((segment) => {
    const length = (Math.max(0, Math.min(100, segment.share)) / 100) * circumference;
    const arc: DonutArc = {
      key: segment.key,
      tone: segment.tone,
      dashArray: `${length} ${Math.max(0, circumference - length)}`,
      dashOffset: -offset,
    };
    offset += length;
    return arc;
  });
};
