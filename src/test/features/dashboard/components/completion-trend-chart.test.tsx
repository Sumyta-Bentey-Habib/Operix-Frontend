import { readFileSync } from "node:fs";
import path from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CompletionTrendChart } from "@/features/dashboard/components/CompletionTrendChart/CompletionTrendChart";
import {
  MAX_TREND_LABELS,
  MIN_TREND_LABEL_SPACING,
  MIN_TREND_LABEL_SPACING_WEEK,
  calculateBarPercent,
  formatTrendBucketFullDate,
  getTrendLabelCapacity,
  getTrendLabelStep,
  getTrendSubtitle,
  isTrendLabelVisible,
  readTrendSeries,
  shouldShowTrendValues,
} from "@/features/dashboard/components/CompletionTrendChart/CompletionTrendChart.helpers";
import { COMPLETION_TREND_STRINGS } from "@/features/dashboard/components/CompletionTrendChart/CompletionTrendChart.strings";
import { formatTrendBucketDate } from "@/features/dashboard/utils/dashboard-format";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import {
  makeMemberOverview,
  makeSuperAdminOverview,
  makeTrends,
} from "@/test/support/fixtures/dashboard";
import type { CompletionTrendPoint } from "@/features/dashboard/types/dashboard.types";

/**
 * Completion Trends presentation contract (UI-D05-A).
 *
 * Verified backend contract: `GET /dashboard/trends?days=7|30|90` returns one
 * bucket per calendar day for the window, zero-filled, with an integer
 * `completedTasks`. There is no null/"missing day" shape, so these tests check
 * that the chart draws only real buckets, states a genuine all-zero window in
 * words, and reports an unreadable payload as unavailable instead of inventing
 * values.
 *
 * Chart layout is CSS; it is verified in a real browser (see the D05-A report).
 * These assertions cover structure, wording, accessibility and honesty.
 */

const END = Date.UTC(2026, 10, 29);
const dayDate = (daysBeforeEnd: number) =>
  new Date(END - daysBeforeEnd * 86_400_000).toISOString().slice(0, 10);

const buildSeries = (days: number, values: readonly number[]): CompletionTrendPoint[] =>
  values.map((value, index) => ({
    date: dayDate(days - 1 - index),
    completedTasks: value,
  }));

const week = () => buildSeries(7, [0, 1, 3, 0, 2, 0, 5]);

const buckets = () => document.querySelectorAll("[data-trend-bucket]");
const bars = () => document.querySelectorAll("[data-trend-bar]");
const valueLabels = () => document.querySelectorAll("[data-trend-value-label]");
const dateLabels = () =>
  [...document.querySelectorAll("[data-trend-label]")].filter(
    (node) => (node.textContent ?? "").trim().length > 0,
  );
const axisTicks = () =>
  [...document.querySelectorAll("[data-trend-axis-tick]")].map((node) =>
    (node.textContent ?? "").trim(),
  );

describe("Completion Trends - data contract and helpers", () => {
  it("reads a real series without inventing buckets", () => {
    const series = readTrendSeries(week());

    expect(series.isValid).toBe(true);
    expect(series.points).toHaveLength(7);
    expect(series.maxValue).toBe(5);
    expect(series.totalCompleted).toBe(11);
    expect(new Set(series.points.map((point) => point.date)).size).toBe(7);
  });

  it("treats an unreadable payload as invalid instead of zero", () => {
    const cases = [
      [{ date: "2026-11-29", completedTasks: Number.NaN }],
      [{ date: "2026-11-29", completedTasks: -3 }],
      [{ date: "2026-11-29", completedTasks: 2.5 }],
      [{ date: "2026-11-29", completedTasks: null as unknown as number }],
      [{ date: "", completedTasks: 1 }],
      undefined,
      null,
    ];

    for (const input of cases) {
      const series = readTrendSeries(input as unknown as CompletionTrendPoint[]);
      expect(series.isValid).toBe(false);
      expect(series.totalCompleted).toBe(0);
    }
  });

  it("keeps a measured zero distinct from an absent bucket", () => {
    const series = readTrendSeries(buildSeries(3, [0, 0, 0]));

    // The buckets exist (isValid) and the sum is a measured zero.
    expect(series.isValid).toBe(true);
    expect(series.points).toHaveLength(3);
    expect(series.totalCompleted).toBe(0);
    expect(series.maxValue).toBe(0);
  });

  it("scales bars linearly against the window maximum", () => {
    expect(calculateBarPercent(5, 5)).toBe(100);
    expect(calculateBarPercent(1, 4)).toBe(25);
    expect(calculateBarPercent(0, 5)).toBe(0);
    expect(calculateBarPercent(3, 0)).toBe(0);
    // Never above the plot, never negative.
    expect(calculateBarPercent(9, 5)).toBeLessThanOrEqual(100);
  });

  it("thins 30/90-day labels, anchored on the most recent bucket", () => {
    expect(getTrendLabelStep(7)).toBe(1);
    expect(getTrendLabelStep(30)).toBe(4);
    expect(getTrendLabelStep(90)).toBe(12);

    const visible = (count: number) =>
      Array.from({ length: count }, (_, index) => index).filter((index) =>
        isTrendLabelVisible(index, count, getTrendLabelStep(count)),
      );

    // Every day is labelled in a week.
    expect(visible(7)).toHaveLength(7);
    // Dense windows keep roughly eight labels and always include the last day.
    expect(visible(30)).toHaveLength(8);
    expect(visible(90)).toHaveLength(8);
    expect(visible(30).at(-1)).toBe(29);
    expect(visible(90).at(-1)).toBe(89);
  });

  it("sizes the label budget from the measured axis width (UI-D05-C1a)", () => {
    // Unmeasured (server render / jsdom) keeps the desktop budget rather than
    // showing no axis at all.
    expect(getTrendLabelCapacity(null)).toBe(MAX_TREND_LABELS);
    expect(getTrendLabelCapacity(undefined)).toBe(MAX_TREND_LABELS);
    expect(getTrendLabelCapacity(0)).toBe(MAX_TREND_LABELS);
    expect(getTrendLabelCapacity(Number.NaN)).toBe(MAX_TREND_LABELS);

    // Measured widths: a phone plot cannot carry eight labels, a desktop plot can.
    expect(getTrendLabelCapacity(MIN_TREND_LABEL_SPACING * 8)).toBe(MAX_TREND_LABELS);
    expect(getTrendLabelCapacity(533)).toBe(MAX_TREND_LABELS);
    expect(getTrendLabelCapacity(266)).toBe(5);
    expect(getTrendLabelCapacity(MIN_TREND_LABEL_SPACING * 3)).toBe(3);

    // A week packs its labels closer than a thinned 30/90-day anchor axis.
    expect(getTrendLabelCapacity(266, MIN_TREND_LABEL_SPACING_WEEK)).toBe(7);
    expect(getTrendLabelCapacity(232, MIN_TREND_LABEL_SPACING_WEEK)).toBe(6);

    // Two endpoints are always printed, however narrow the card gets.
    expect(getTrendLabelCapacity(10)).toBe(2);
    expect(getTrendLabelCapacity(MIN_TREND_LABEL_SPACING)).toBe(2);
  });

  it("keeps 30/90-day labels legible on a narrow axis by printing fewer", () => {
    // Wide axis: the unchanged eight-label axis.
    expect(getTrendLabelStep(30, 533)).toBe(4);
    expect(getTrendLabelStep(90, 533)).toBe(12);

    // Phone-width axis (266px): five anchors, still ending on today.
    expect(getTrendLabelStep(30, 266)).toBe(6);
    expect(getTrendLabelStep(90, 266)).toBe(18);

    const visible = (count: number, width: number | null) => {
      const step = getTrendLabelStep(count, width);
      return Array.from({ length: count }, (_, index) => index).filter((index) =>
        isTrendLabelVisible(index, count, step),
      );
    };

    expect(visible(30, 266)).toHaveLength(5);
    expect(visible(90, 266)).toHaveLength(5);
    expect(visible(30, 266).at(-1)).toBe(29);
    expect(visible(90, 266).at(-1)).toBe(89);

    // A 390px phone still labels the whole week...
    expect(getTrendLabelStep(7, 266)).toBe(1);
    expect(visible(7, 266)).toHaveLength(7);

    // ...but a 320px phone cannot: the day labels thin instead of overlapping.
    expect(getTrendLabelStep(7, 232)).toBe(2);
    expect(visible(7, 232)).toEqual([0, 2, 4, 6]);
  });

  it("shows per-bar values only while they can be read", () => {
    expect(shouldShowTrendValues(0)).toBe(false);
    expect(shouldShowTrendValues(7)).toBe(true);
    expect(shouldShowTrendValues(14)).toBe(true);
    expect(shouldShowTrendValues(30)).toBe(false);
    expect(shouldShowTrendValues(90)).toBe(false);
  });

  it("states the measured total, and claims nothing when no bucket exists", () => {
    expect(getTrendSubtitle(11, 7)).toBe("11 tasks completed in selected window");
    expect(getTrendSubtitle(0, 7)).toBe("0 tasks completed in selected window");
    expect(getTrendSubtitle(0, 0)).toBe("Task completion velocity across recent period");
  });
});

describe("Completion Trends - populated week", () => {
  it("draws one slot per day and a bar only where tasks were completed", () => {
    render(<CompletionTrendChart points={week()} />);

    expect(buckets()).toHaveLength(7);
    // Values are 0,1,3,0,2,0,5 - four days carry a real count.
    expect(bars()).toHaveLength(4);
    expect(valueLabels()).toHaveLength(7);
  });

  it("keeps the axis and header anchored to the real numbers", () => {
    render(<CompletionTrendChart points={week()} />);

    expect(axisTicks()).toEqual(["5", "0"]);
    expect(screen.getByText("11 tasks completed in selected window")).toBeInTheDocument();
    expect(screen.getByText("Completion trend, last 7 days.")).toBeInTheDocument();
    expect(screen.getByText("11 tasks completed in the selected window.")).toBeInTheDocument();
  });

  it("exposes every bucket as text for nonvisual readers", () => {
    render(<CompletionTrendChart points={week()} />);

    const items = screen.getAllByRole("listitem");

    expect(items).toHaveLength(7);
    expect(items[0]).toHaveTextContent("Nov 23: 0 tasks completed.");
    expect(items[2]).toHaveTextContent("Nov 25: 3 tasks completed.");
    expect(items[6]).toHaveTextContent("Nov 29: 5 tasks completed.");
  });

  it("matches every tooltip to its bucket", () => {
    render(<CompletionTrendChart points={week()} />);

    // Every tooltip restates its own bucket; none is borrowed from a neighbour.
    // UI-D05-C3-B5 split it into a date header plus one label/value row, so each
    // field is checked against the bucket it came from rather than one blob.
    for (const column of [...buckets()]) {
      const value = Number(column.getAttribute("data-trend-value"));
      const day = column.getAttribute("data-trend-bucket") ?? "";
      const tooltip = column.querySelector("[data-trend-tooltip]");

      expect(tooltip).not.toBeNull();
      expect(tooltip?.querySelector("[data-trend-tooltip-date]")?.textContent?.trim()).toBe(
        formatTrendBucketFullDate(day),
      );
      expect(tooltip?.querySelector("[data-trend-tooltip-value]")?.textContent?.trim()).toBe(
        String(value),
      );
      expect(tooltip?.textContent).toContain(
        value === 1 ? COMPLETION_TREND_STRINGS.tooltipMetricLabel(1) : "Tasks completed",
      );
    }
  });

  it("renders the chart as decoration, not as a second reading of the data", () => {
    render(<CompletionTrendChart points={week()} />);

    const region = document.querySelector("[data-trend-density]")?.closest("[aria-hidden='true']");

    expect(region).not.toBeNull();
    // The visible values are hidden from assistive tech; the sr-only list is not.
    expect(region).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Completion Trends - empty, zero and unreadable states", () => {
  it("reports an empty response without drawing a chart", () => {
    render(<CompletionTrendChart points={[]} />);

    expect(screen.getByText(COMPLETION_TREND_STRINGS.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(COMPLETION_TREND_STRINGS.emptyMessage)).toBeInTheDocument();
    expect(buckets()).toHaveLength(0);
    expect(bars()).toHaveLength(0);
    expect(screen.queryByText(/tasks completed in the selected window/)).not.toBeInTheDocument();
    // No fabricated zero total either.
    expect(screen.getByText("Task completion velocity across recent period")).toBeInTheDocument();
  });

  it("says an all-zero window is zero instead of drawing empty bars", () => {
    render(<CompletionTrendChart points={buildSeries(3, [0, 0, 0])} />);

    expect(buckets()).toHaveLength(3);
    expect(bars()).toHaveLength(0);
    expect(screen.getByText("No tasks completed in this period.")).toBeInTheDocument();
    expect(screen.getByText("Completed tasks will appear here.")).toBeInTheDocument();
    expect(screen.getByText("0 tasks completed in selected window")).toBeInTheDocument();
    expect(screen.getByText(COMPLETION_TREND_STRINGS.summaryAllZero)).toBeInTheDocument();
    // No scale to communicate and no per-day list of zeroes.
    expect(axisTicks()).toEqual([]);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
  });

  it("refuses to draw an unreadable payload", () => {
    const unreadable = [
      { date: "2026-11-23", completedTasks: 2 },
      { date: "2026-11-24", completedTasks: Number.NaN },
      { date: "2026-11-25", completedTasks: 1 },
    ] as CompletionTrendPoint[];

    render(<CompletionTrendChart points={unreadable} />);

    expect(screen.getByText(COMPLETION_TREND_STRINGS.unavailableTitle)).toBeInTheDocument();
    expect(screen.getByText(COMPLETION_TREND_STRINGS.unavailableMessage)).toBeInTheDocument();
    expect(buckets()).toHaveLength(0);
    expect(bars()).toHaveLength(0);
    expect(screen.queryByText("Completion trend, last 3 days.")).not.toBeInTheDocument();
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
  });

  it("treats a non-series payload as unavailable, not as an empty week", () => {
    render(<CompletionTrendChart points={undefined as unknown as CompletionTrendPoint[]} />);

    expect(screen.getByText(COMPLETION_TREND_STRINGS.unavailableTitle)).toBeInTheDocument();
    expect(screen.queryByText(COMPLETION_TREND_STRINGS.emptyTitle)).not.toBeInTheDocument();
  });
});

describe("Completion Trends - period selector", () => {
  it("states the selection and reports the chosen window", () => {
    const onChange = vi.fn();

    render(<CompletionTrendChart points={week()} days={7} onDaysChange={onChange} />);

    const group = screen.getByRole("group", { name: "Completion Trend period" });
    const buttons = within(group).getAllByRole("button");

    expect(buttons).toHaveLength(3);
    expect(buttons.map((button) => button.textContent)).toEqual(["7 Days", "30 Days", "90 Days"]);
    expect(screen.getByRole("button", { name: "7 Days" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "30 Days" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: "90 Days" }));

    // The existing request behaviour is preserved: the same numeric day value.
    expect(onChange).toHaveBeenCalledWith(90);
  });

  it("keeps the selector keyboard-operable and out of the way when unused", () => {
    const onChange = vi.fn();

    const { rerender } = render(
      <CompletionTrendChart points={week()} days={30} onDaysChange={onChange} />,
    );

    // Native buttons: focusable, Enter/Space activate them, and the current
    // selection is exposed as pressed (the focus ring lives in the stylesheet).
    const active = screen.getByRole("button", { name: "30 Days" });
    active.focus();
    expect(active).toHaveFocus();
    fireEvent.click(active);
    expect(onChange).toHaveBeenCalledWith(30);

    rerender(<CompletionTrendChart points={week()} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });

  it("keeps the chart readable for a 30-day window", () => {
    render(
      <CompletionTrendChart
        points={buildSeries(
          30,
          Array.from({ length: 30 }, (_, i) => i % 3),
        )}
      />,
    );

    expect(buckets()).toHaveLength(30);
    expect(document.querySelector("[data-trend-density]")).toHaveAttribute(
      "data-trend-density",
      "dense",
    );
    // No colliding per-bar values; the last day is always labelled.
    expect(valueLabels()).toHaveLength(0);
    expect(dateLabels()).toHaveLength(8);
    expect(dateLabels().at(-1)).toHaveTextContent("Nov 29");
  });

  it("keeps the chart readable for a 90-day window", () => {
    const ninety = buildSeries(
      90,
      Array.from({ length: 90 }, (_, index) => (index % 17 === 0 ? 4 : 0)),
    );

    render(<CompletionTrendChart points={ninety} />);

    expect(buckets()).toHaveLength(90);
    expect(bars()).toHaveLength(6);
    expect(dateLabels()).toHaveLength(8);
    expect(dateLabels().at(-1)).toHaveTextContent("Nov 29");
    expect(axisTicks()).toEqual(["4", "0"]);
  });

  it("anchors every date label to the bucket it is drawn over (UI-D05-C1a)", () => {
    const thirty = buildSeries(
      30,
      Array.from({ length: 30 }, (_, index) => index % 4),
    );

    render(<CompletionTrendChart points={thirty} />);

    // One slot per bucket keeps the label centred on its own bar, even though
    // only every `step`-th slot carries text.
    const slots = [...document.querySelectorAll("[data-trend-label-slot]")];
    expect(slots).toHaveLength(30);

    slots.forEach((slot, index) => {
      const label = slot.querySelector("[data-trend-label]");

      if (!label) return;

      // The printed text and the machine-readable date must both belong to this
      // bucket, not to a neighbour.
      expect(label).toHaveAttribute("data-trend-label-date", thirty[index].date);
      expect(label).toHaveTextContent(formatTrendBucketDate(thirty[index].date));
    });

    // Only labelled slots carry text; the empty ones stay empty.
    expect(slots.filter((slot) => slot.textContent?.trim())).toHaveLength(8);
  });
});

describe("Completion Trends - presentation and accessibility contracts", () => {
  const CHART_DIR = path.resolve(
    import.meta.dirname,
    "../../../../features/dashboard/components/CompletionTrendChart",
  );
  const readChartSource = (file: string) => readFileSync(path.join(CHART_DIR, file), "utf8");
  const chartSources = [
    "CompletionTrendChart.tsx",
    "CompletionTrendBarColumn.tsx",
    "CompletionTrendAxis.tsx",
    "CompletionTrendGridLines.tsx",
    "CompletionTrendDaysSelector.tsx",
    "CompletionTrendEmptyOverlay.tsx",
  ].map((file) => readChartSource(file));

  it("styles the live chart with theme tokens only, never a hard-coded colour", () => {
    /* UI-D05-C3-B5 moved the chart onto Tailwind utilities, so the guarantee now
       lives in the TSX. Shadow utilities are the only place a raw rgba is
       allowed: an inset highlight and a drop shadow have no colour token in the
       theme layer, and both are copied from the already-approved sibling panels.
       Everything that paints a surface, a border, a bar or text must be a token. */
    const withoutShadows = (source: string) => source.replace(/shadow-\[[^\]]*\]/g, "");

    for (const source of chartSources) {
      expect(source).not.toMatch(/#[0-9a-f]{3,8}\b/i);
      expect(withoutShadows(source)).not.toMatch(/rgba?\(/i);
      expect(source).not.toMatch(/linear-gradient|radial-gradient/i);
      expect(source).not.toMatch(/@apply/);
      expect(source).not.toMatch(/import\s+styles\s+from\s+["'][^"']+\.module\.css["']/);
    }

    // The bar carries the brand family, not an invented palette entry.
    const bar = readChartSource("CompletionTrendBarColumn.tsx");
    expect(bar).toContain("from-brand-hover");
    expect(bar).toContain("via-brand");
    expect(bar).toContain("to-brand/60");

    // Keyboard focus and reduced motion are still part of the contract.
    expect(readChartSource("CompletionTrendDaysSelector.tsx")).toContain("focus-visible:");
    for (const source of chartSources) {
      if (source.includes("transition")) expect(source).toContain("motion-reduce:transition-none");
    }

    /* The legacy stylesheet is deliberately left on disk and untouched: this
       batch changed no CSS file, and its removal is a separate cleanup. */
    const legacyCss = readChartSource("CompletionTrendChart.module.css");
    expect(legacyCss).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(legacyCss).not.toMatch(/rgba?\(/i);
    expect(legacyCss).toContain("var(--success)");
  });

  it("never clips a date label (UI-D05-C1a regression guard)", () => {
    /* The label is out of flow so its natural width cannot be squeezed by a
       one-bucket slot; the label count adapts instead. Asserted on the live
       component, plus the legacy rule that documented the original defect. */
    const chart = readChartSource("CompletionTrendChart.tsx");
    const labelClasses = (chart.match(
      /data-trend-label=""[\s\S]*?className=\{\[[\s\S]*?\]\.join/,
    ) ?? [])[0];

    expect(labelClasses, "date label markup not found").toBeTruthy();
    expect(labelClasses).toContain("absolute");
    expect(labelClasses).toContain("whitespace-nowrap");
    expect(labelClasses).not.toContain("truncate");
    expect(labelClasses).not.toContain("text-ellipsis");
    expect(labelClasses).not.toContain("overflow-hidden");

    const legacy = readChartSource("CompletionTrendChart.module.css").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    expect(legacy).not.toMatch(/text-overflow/i);
  });

  it("offers no interaction beyond the period selector", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    render(<CompletionTrendChart points={week()} days={7} onDaysChange={() => {}} />);

    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockRestore();
  });
});

describe("Completion Trends - role dashboards are unchanged", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the KPI band when trends are still loading or failed", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} trends={null} days={7} />);

    // The overview owns its own state: KPIs are visible without trend data.
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.getByText("47.25%")).toBeInTheDocument();
    expect(screen.getByText("Total: 100")).toBeInTheDocument();
    expect(screen.getByText("33 People")).toBeInTheDocument();
    expect(screen.getByText("— Teams")).toBeInTheDocument();

    // The chart is not mounted at all; the existing fallback card is.
    expect(screen.queryByText("Completion Trends")).not.toBeInTheDocument();
    expect(screen.getByText("Management Reports Breakdown")).toBeInTheDocument();
  });

  it("renders the chart alongside untouched KPIs when trends resolve", () => {
    render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );

    expect(screen.getByText("Completion Trends")).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.getByText("47.25%")).toBeInTheDocument();
    expect(screen.getByText("— Teams")).toBeInTheDocument();
    expect(screen.getByText("3 tasks completed in selected window")).toBeInTheDocument();
  });

  it("leaves the Member band intact when the chart is present", () => {
    render(<MemberDashboard overview={makeMemberOverview()} trends={makeTrends()} days={7} />);

    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.getByText("1 Revision")).toBeInTheDocument();
    expect(screen.getByText("66.67%")).toBeInTheDocument();
    expect(screen.getByText("Completion Trends")).toBeInTheDocument();
  });
});
