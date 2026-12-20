import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CompletionTrendChart } from "@/features/dashboard/components/CompletionTrendChart/CompletionTrendChart";
import {
  TOOLTIP_MAX_OFFSET_PERCENT,
  calculateBarPercent,
  formatTrendBucketFullDate,
  getTooltipAlignment,
  getTooltipOffset,
  readTrendSeries,
} from "@/features/dashboard/components/CompletionTrendChart/CompletionTrendChart.helpers";
import { COMPLETION_TREND_STRINGS } from "@/features/dashboard/components/CompletionTrendChart/CompletionTrendChart.strings";
import { formatTrendBucketDate } from "@/features/dashboard/utils/dashboard-format";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { makeSuperAdminOverview, makeTrends } from "@/test/support/fixtures/dashboard";
import type { CompletionTrendPoint } from "@/features/dashboard/types/dashboard.types";

/**
 * Premium Completion Trends (UI-D05-C3-B5).
 *
 * B5 restyled one existing series. These tests pin the two things a styling pass
 * can quietly break - that the bars still measure real completed-task counts
 * one-for-one, and that nothing from the reference's *stacked* chart (a second
 * series, a status breakdown, a percentage) was imported along with its look.
 *
 * The data contract and the C1a label budget are already covered by
 * `completion-trend-chart.test.tsx`; this file adds the visual/geometry contract
 * and the surrounding invariants B5 was told not to disturb.
 */

const END = Date.UTC(2026, 10, 29);
const dayDate = (daysBeforeEnd: number) =>
  new Date(END - daysBeforeEnd * 86_400_000).toISOString().slice(0, 10);

const buildSeries = (days: number, values: readonly number[]): CompletionTrendPoint[] =>
  values.map((value, index) => ({ date: dayDate(days - 1 - index), completedTasks: value }));

const week = () => buildSeries(7, [0, 1, 3, 0, 2, 0, 5]);

const buckets = () => [...document.querySelectorAll("[data-trend-bucket]")];
const bars = () => [...document.querySelectorAll("[data-trend-bar]")];
const tooltips = () => [...document.querySelectorAll("[data-trend-tooltip]")];

const CHART_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components/CompletionTrendChart",
);
const readChartSource = (file: string) => readFileSync(path.join(CHART_DIR, file), "utf8");

describe("Bars still measure the real completed-task counts", () => {
  it("draws exactly one bar per day that carries a count", () => {
    render(<CompletionTrendChart points={week()} />);

    // Values are 0,1,3,0,2,0,5: four days are nonzero.
    expect(buckets()).toHaveLength(7);
    expect(bars()).toHaveLength(4);
    expect(buckets().map((column) => Number(column.getAttribute("data-trend-value")))).toEqual([
      0, 1, 3, 0, 2, 0, 5,
    ]);
  });

  it("keeps bar height proportional to the count, with no floor and no clipping", () => {
    render(<CompletionTrendChart points={week()} />);

    // Window maximum is 5, so 1 -> 20%, 3 -> 60%, 2 -> 40%, 5 -> 100%.
    expect(bars().map((bar) => (bar as HTMLElement).style.height)).toEqual([
      "20%",
      "60%",
      "40%",
      "100%",
    ]);

    for (const value of [0, 1, 3, 5]) {
      const percent = calculateBarPercent(value, 5);
      expect(percent).toBeGreaterThanOrEqual(0);
      expect(percent).toBeLessThanOrEqual(100);
    }
  });

  it("renders no bar at all for a measured zero day, but still reports the zero", () => {
    render(<CompletionTrendChart points={week()} />);

    const zeroDay = buckets()[0];
    expect(zeroDay.getAttribute("data-trend-value")).toBe("0");
    expect(zeroDay.querySelector("[data-trend-bar]")).toBeNull();
    // The tooltip is the honest part: a real bucket with a real zero.
    expect(zeroDay.querySelector("[data-trend-tooltip-value]")).toHaveTextContent("0");
  });

  it("handles a large window maximum without an invented scale", () => {
    render(<CompletionTrendChart points={buildSeries(7, [1000, 0, 250, 0, 500, 0, 750])} />);

    expect(
      [...document.querySelectorAll("[data-trend-axis-tick]")].map((tick) =>
        (tick.textContent ?? "").trim(),
      ),
    ).toEqual(["1,000", "0"]);
    // The largest day fills the plot; the rest keep their proportion.
    expect((bars()[0] as HTMLElement).style.height).toBe("100%");
    expect((bars()[1] as HTMLElement).style.height).toBe("25%");
    expect((bars()[2] as HTMLElement).style.height).toBe("50%");
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  });

  it("never emits an invalid or negative geometry value", () => {
    const series = readTrendSeries(week());

    for (const point of series.points) {
      const percent = calculateBarPercent(point.completedTasks, series.maxValue);
      expect(Number.isFinite(percent)).toBe(true);
      expect(percent).toBeGreaterThanOrEqual(0);
      expect(Number.isNaN(percent)).toBe(false);
    }

    // No buckets / a zero maximum cannot divide by zero.
    expect(calculateBarPercent(0, 0)).toBe(0);
    expect(calculateBarPercent(4, 0)).toBe(0);
  });

  it("keeps the all-zero window worded, not drawn", () => {
    render(<CompletionTrendChart points={buildSeries(3, [0, 0, 0])} />);

    expect(bars()).toHaveLength(0);
    expect(screen.getByText("No tasks completed in this period.")).toBeInTheDocument();
    expect(screen.getByText("Completed tasks will appear here.")).toBeInTheDocument();
    // No scale is claimed when every bucket is zero.
    expect(document.querySelectorAll("[data-trend-axis-tick]")).toHaveLength(0);
  });

  it("shows a supportable protocol failure as unavailable rather than as zero", () => {
    render(
      <CompletionTrendChart
        points={[{ date: "2026-11-23", completedTasks: Number.NaN }] as CompletionTrendPoint[]}
      />,
    );

    expect(screen.getByText(COMPLETION_TREND_STRINGS.unavailableTitle)).toBeInTheDocument();
    expect(bars()).toHaveLength(0);
    expect(screen.queryByText("No tasks completed in this period.")).not.toBeInTheDocument();
  });
});

describe("Each range keeps its own bucket count and labels", () => {
  it("labels every day of a 7-day window", () => {
    const series = week();
    render(<CompletionTrendChart points={series} />);

    const labels = [...document.querySelectorAll("[data-trend-label]")];
    expect(buckets()).toHaveLength(7);
    expect(labels).toHaveLength(7);
    labels.forEach((label, index) => {
      expect(label).toHaveTextContent(formatTrendBucketDate(series[index].date));
      expect(label.getAttribute("data-trend-label-date")).toBe(series[index].date);
    });
  });

  it("thins and densifies 30 and 90-day windows without dropping buckets", () => {
    const thirty = buildSeries(
      30,
      Array.from({ length: 30 }, (_, index) => index % 3),
    );
    const { unmount } = render(<CompletionTrendChart points={thirty} />);

    expect(buckets()).toHaveLength(30);
    expect(document.querySelector("[data-trend-density]")).toHaveAttribute(
      "data-trend-density",
      "dense",
    );
    expect(document.querySelectorAll("[data-trend-value-label]")).toHaveLength(0);
    unmount();

    const ninety = buildSeries(
      90,
      Array.from({ length: 90 }, (_, index) => index % 17),
    );
    render(<CompletionTrendChart points={ninety} />);

    expect(buckets()).toHaveLength(90);
    expect(document.querySelector("[data-trend-label]")).not.toBeNull();
    // The last bucket is always labelled, so "today" is never lost.
    expect([...document.querySelectorAll("[data-trend-label]")].at(-1)).toHaveTextContent(
      formatTrendBucketDate(ninety[89].date),
    );
  });

  it("prints dates across a year boundary without shifting a day", () => {
    const series: CompletionTrendPoint[] = [
      { date: "2026-12-30", completedTasks: 1 },
      { date: "2026-12-31", completedTasks: 2 },
      { date: "2027-01-01", completedTasks: 3 },
    ];

    render(<CompletionTrendChart points={series} />);

    expect(
      [...document.querySelectorAll("[data-trend-label]")].map((label) =>
        (label.textContent ?? "").trim(),
      ),
    ).toEqual(["Dec 30", "Dec 31", "Jan 1"]);

    expect(
      [...document.querySelectorAll("[data-trend-tooltip-date]")].map((label) =>
        (label.textContent ?? "").trim(),
      ),
    ).toEqual(["Dec 30, 2026", "Dec 31, 2026", "Jan 1, 2027"]);
  });
});

describe("Tooltip content and geometry", () => {
  it("shows the bucket's own date and count, with a supporting label", () => {
    render(<CompletionTrendChart points={week()} />);

    expect(tooltips()).toHaveLength(7);

    for (const column of buckets()) {
      const value = Number(column.getAttribute("data-trend-value"));
      const day = column.getAttribute("data-trend-bucket") ?? "";
      const tooltip = column.querySelector("[data-trend-tooltip]") as HTMLElement;

      expect(tooltip.querySelector("[data-trend-tooltip-date]")).toHaveTextContent(
        formatTrendBucketFullDate(day),
      );
      expect(tooltip.querySelector("[data-trend-tooltip-value]")).toHaveTextContent(String(value));
      expect(tooltip).toHaveTextContent(COMPLETION_TREND_STRINGS.tooltipMetricLabel(value));
    }
  });

  it("agrees in number for a single task", () => {
    expect(COMPLETION_TREND_STRINGS.tooltipMetricLabel(1)).toBe("Task completed");
    expect(COMPLETION_TREND_STRINGS.tooltipMetricLabel(0)).toBe("Tasks completed");
    expect(COMPLETION_TREND_STRINGS.tooltipMetricLabel(5)).toBe("Tasks completed");
  });

  it("formats a full bucket date, and never prints Invalid Date", () => {
    expect(formatTrendBucketFullDate("2026-11-29")).toBe("Nov 29, 2026");
    expect(formatTrendBucketFullDate("2027-01-01")).toBe("Jan 1, 2027");
    // Unparseable payloads degrade to the raw string rather than a broken date.
    expect(formatTrendBucketFullDate("not-a-date")).toBe("not-a-date");
  });

  it("keeps the tooltip inside the card on a full-height bar", () => {
    expect(getTooltipOffset(0)).toBe(0);
    expect(getTooltipOffset(42)).toBe(42);
    expect(getTooltipOffset(100)).toBe(TOOLTIP_MAX_OFFSET_PERCENT);
    expect(getTooltipOffset(Number.NaN)).toBe(0);
    expect(getTooltipOffset(-10)).toBe(0);

    render(<CompletionTrendChart points={week()} />);
    // The 100% bar's tooltip is capped, not pushed above the plot row.
    const full = buckets()[6];
    expect((full.querySelector("[data-trend-tooltip]") as HTMLElement).style.bottom).toBe(
      `calc(${TOOLTIP_MAX_OFFSET_PERCENT}% + 6px)`,
    );
  });

  it("pins tooltips at both edges and centres the rest", () => {
    expect(getTooltipAlignment(0, 7)).toBe("start");
    expect(getTooltipAlignment(1, 7)).toBe("start");
    expect(getTooltipAlignment(2, 7)).toBe("center");
    expect(getTooltipAlignment(5, 7)).toBe("end");
    expect(getTooltipAlignment(6, 7)).toBe("end");
    expect(getTooltipAlignment(0, 1)).toBe("center");
    // Dense windows pin the whole outer quarter, not only two buckets.
    expect(getTooltipAlignment(2, 30)).toBe("start");
    expect(getTooltipAlignment(27, 30)).toBe("end");
    expect(getTooltipAlignment(15, 30)).toBe("center");
    expect(getTooltipAlignment(20, 90)).toBe("start");
    expect(getTooltipAlignment(69, 90)).toBe("end");

    render(<CompletionTrendChart points={week()} />);

    expect(tooltips().map((node) => node.getAttribute("data-trend-tooltip-align"))).toEqual([
      "start",
      "start",
      "center",
      "center",
      "center",
      "end",
      "end",
    ]);
  });

  it("pins the edge buckets of a 90-day window too", () => {
    const ninety = buildSeries(
      90,
      Array.from({ length: 90 }, (_, index) => index % 7),
    );
    render(<CompletionTrendChart points={ninety} />);

    const list = tooltips();
    expect(list[0].getAttribute("data-trend-tooltip-align")).toBe("start");
    expect(list[1].getAttribute("data-trend-tooltip-align")).toBe("start");
    expect(list[45].getAttribute("data-trend-tooltip-align")).toBe("center");
    expect(list[88].getAttribute("data-trend-tooltip-align")).toBe("end");
    expect(list[89].getAttribute("data-trend-tooltip-align")).toBe("end");
  });

  it("stays decorative: it never intercepts the pointer or the screen reader", () => {
    render(<CompletionTrendChart points={week()} />);

    for (const tooltip of tooltips()) {
      expect(tooltip).toHaveAttribute("aria-hidden", "true");
      expect(tooltip.className).toContain("pointer-events-none");
    }
  });
});

describe("Non-pointer readers get the same numbers", () => {
  it("exposes every bucket as text for a 30-day window", () => {
    const thirty = buildSeries(
      30,
      Array.from({ length: 30 }, (_, index) => index % 4),
    );
    render(<CompletionTrendChart points={thirty} />);

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(30);
    items.forEach((item, index) => {
      expect(item).toHaveTextContent(
        `${formatTrendBucketDate(thirty[index].date)}: ${thirty[index].completedTasks} ${
          thirty[index].completedTasks === 1 ? "task" : "tasks"
        } completed.`,
      );
    });
    expect(screen.getByText("Completion trend, last 30 days.")).toBeInTheDocument();
  });

  it("prints the count as visible text while the bars are still wide enough", () => {
    // The touch/pointer-free path for a phone-sized window: the numbers are on
    // the chart itself, not only inside a hover tooltip.
    render(<CompletionTrendChart points={week()} />);

    expect(
      [...document.querySelectorAll("[data-trend-value-label]")].map((label) =>
        (label.textContent ?? "").trim(),
      ),
    ).toEqual(["0", "1", "3", "0", "2", "0", "5"]);
  });

  it("offers no focusable bar, so the chart adds no tab stops", () => {
    render(<CompletionTrendChart points={week()} days={7} onDaysChange={() => {}} />);

    // Three period buttons and nothing else; the bars are not controls.
    expect(screen.getAllByRole("button")).toHaveLength(3);
    for (const column of buckets()) {
      expect(column).not.toHaveAttribute("tabindex");
      expect(column.querySelectorAll("button, a, input")).toHaveLength(0);
    }
  });
});

describe("B5 imports no second series", () => {
  it("draws one unsegmented bar per bucket, with no legend", () => {
    render(<CompletionTrendChart points={week()} />);

    for (const bar of bars()) {
      expect(bar.children).toHaveLength(0);
    }
    // The reference stacks Completed / In Progress / Pending; the payload does
    // not carry that composition, so no stack and no legend may appear.
    expect(document.querySelector("[data-trend-legend]")).toBeNull();
    expect(screen.queryByText(/in progress/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/overdue/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/pending/i)).not.toBeInTheDocument();
  });

  it("shows no fabricated percentage anywhere", () => {
    render(<CompletionTrendChart points={week()} />);

    expect(document.body.textContent).not.toMatch(/\d%/);
    expect(document.body.textContent).not.toMatch(/\d\.\d+%/);
  });

  it("keeps the count axis rather than the reference's rate axis", () => {
    render(<CompletionTrendChart points={week()} />);

    expect(
      [...document.querySelectorAll("[data-trend-axis-tick]")].map((tick) =>
        (tick.textContent ?? "").trim(),
      ),
    ).toEqual(["5", "0"]);
  });

  it("uses brand tokens for the bar and no hard-coded palette value", () => {
    const bar = readChartSource("CompletionTrendBarColumn.tsx");

    expect(bar).toContain("from-brand-hover");
    expect(bar).toContain("via-brand");
    expect(bar).toContain("to-brand");
    expect(bar).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    // The only raw colours are the two shadow utilities (highlight + tooltip).
    expect(bar.replace(/shadow-\[[^\]]*\]/g, "")).not.toMatch(/rgba?\(/i);
  });

  it("keeps reduced-motion and theme-token transitions on every animated node", () => {
    const chart = readChartSource("CompletionTrendChart.tsx");
    const bar = readChartSource("CompletionTrendBarColumn.tsx");

    for (const source of [chart, bar]) {
      const transitions = source.match(/transition[^"\s]*/g) ?? [];
      expect(transitions.length).toBeGreaterThan(0);
      expect(source).toContain("motion-reduce:transition-none");
    }
    // No viewport breakpoint decides the chart's columns: only the container and
    // sub-480px type/height refinements are allowed.
    for (const file of ["CompletionTrendChart.tsx", "CompletionTrendBarColumn.tsx"]) {
      expect(readChartSource(file)).not.toMatch(/(^|["\s])(sm|md|lg|xl|2xl):/);
    }
  });
});

describe("B5 leaves the rest of the Dashboard untouched", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("makes no network request of its own", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    render(<CompletionTrendChart points={week()} days={30} onDaysChange={() => {}} />);

    expect(fetchMock).not.toHaveBeenCalled();
    // The chart does not reach into Top Contributors for its data.
    expect(readChartSource("CompletionTrendChart.tsx")).not.toMatch(
      /from\s+["'][^"']*TopContributors/,
    );
  });

  it("keeps the KPI values and the nine-status distribution unchanged", () => {
    render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );

    expect(document.querySelectorAll("[data-exec-kpi-card]")).toHaveLength(4);

    const distribution = document.querySelector("[data-status-distribution]") as HTMLElement;
    expect(distribution).not.toBeNull();
    expect(within(distribution).getAllByRole("listitem")).toHaveLength(9);
  });

  it("keeps the three-panel row's container thresholds intact", () => {
    const row = readFileSync(
      path.resolve(
        import.meta.dirname,
        "../../../../features/dashboard/components/RoleDashboards/DashboardAnalyticsRow.tsx",
      ),
      "utf8",
    );

    expect(row).toContain("@container/analytics");
    expect(row).toContain("@min-[900px]/analytics:grid-cols-2");
    expect(row).toContain(
      "@min-[1320px]/analytics:grid-cols-[minmax(0,340fr)_minmax(0,592fr)_minmax(0,388fr)]",
    );
  });

  it("keeps the gridline set decorative and the baseline stronger", () => {
    render(<CompletionTrendChart points={week()} />);

    const lines = [...document.querySelectorAll("[data-trend-gridline]")];
    expect(lines).toHaveLength(5);
    expect(lines.at(-1)).toHaveAttribute("data-trend-gridline", "baseline");
    expect(
      lines.filter((line) => line.getAttribute("data-trend-gridline") === "guide"),
    ).toHaveLength(4);
  });

  it("keeps the legacy stylesheet on disk but out of the component", () => {
    // Zero CSS changes: the module is untouched and unreferenced, so its removal
    // stays a separate, reviewable cleanup.
    expect(() => readChartSource("CompletionTrendChart.module.css")).not.toThrow();
    for (const file of [
      "CompletionTrendChart.tsx",
      "CompletionTrendBarColumn.tsx",
      "CompletionTrendAxis.tsx",
      "CompletionTrendGridLines.tsx",
      "CompletionTrendDaysSelector.tsx",
      "CompletionTrendEmptyOverlay.tsx",
    ]) {
      expect(readChartSource(file)).not.toMatch(/import\s+[^;]*\.module\.css/);
    }
  });

  it("keeps the period selector's behaviour and pressed state", () => {
    const onChange = vi.fn();
    render(<CompletionTrendChart points={week()} days={30} onDaysChange={onChange} />);

    const buttons = within(
      screen.getByRole("group", { name: "Completion Trend period" }),
    ).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["7 Days", "30 Days", "90 Days"]);
    expect(screen.getByRole("button", { name: "30 Days" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "7 Days" })).toHaveAttribute("aria-pressed", "false");
  });
});
