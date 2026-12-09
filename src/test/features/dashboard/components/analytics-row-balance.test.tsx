import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DashboardAnalyticsRow } from "@/features/dashboard/components/RoleDashboards/DashboardAnalyticsRow";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import { CompletionTrendChart } from "@/features/dashboard/components/CompletionTrendChart/CompletionTrendChart";
import type { DashboardTopContributorsState } from "@/features/dashboard/hooks/use-dashboard-top-contributors";
import {
  makeMemberOverview,
  makeMemberTopContributors,
  makeSuperAdminOverview,
  makeThreeContributors,
  makeTopContributors,
  makeTrends,
} from "@/test/support/fixtures/dashboard";

/**
 * Balanced three-panel analytics row (UI-D05-VP5-B).
 *
 * The row used to declare `items-start`, so every panel was content-sized and
 * top-aligned: the tallest panel (the nine-row status legend) set the row height
 * and the two shorter panels simply stopped early, leaving up to 156px of dead
 * space under them. These cases pin the presentation contract that removed that
 * mismatch, and they pin the parts of the three panels that must NOT change.
 *
 * Geometry itself (equal bottom edges, real card heights) cannot be proven in
 * jsdom - there is no layout engine - so it is verified in the real-browser gate.
 * What is asserted here is the structure that produces it: a stretching grid, a
 * panel body that absorbs the extra height, and per-state content that is truthful.
 */

const COMPONENT_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components",
);

const source = (relative: string) => readFileSync(path.join(COMPONENT_DIR, relative), "utf8");

const analyticsRowSource = source("RoleDashboards/DashboardAnalyticsRow.tsx");
const topContributorsSource = source("TopContributors/TopContributorsPanel.tsx");
const statusSource = source("KpiGrid/StatusPieChart.tsx");
const trendSource = source("CompletionTrendChart/CompletionTrendChart.tsx");

const contributorState = (contributors = makeTopContributors()): DashboardTopContributorsState => ({
  contributors,
  loading: false,
  error: null,
  refresh: vi.fn(),
});

const entries = (count: number) => makeThreeContributors().slice(0, count);

const renderRow = (state: DashboardTopContributorsState) =>
  render(
    <SuperAdminDashboard
      overview={makeSuperAdminOverview()}
      trends={makeTrends()}
      days={7}
      topContributors={state}
    />,
  );

const analyticsPanels = (container: HTMLElement) => [
  ...(container.querySelector("[data-dashboard-analytics]") as HTMLElement).children,
];

describe("the row stretches its panels instead of top-aligning them", () => {
  it("does not top-align the grid, so panels in one row share the row height", () => {
    const { container } = render(
      <DashboardAnalyticsRow>
        <div data-panel="a" />
        <div data-panel="b" />
      </DashboardAnalyticsRow>,
    );
    const grid = container.querySelector("[data-dashboard-analytics]") as HTMLElement;

    // `items-start` forced every card to its own content height, which is what left
    // a 156px gap under the two short panels. Nothing in the row may reintroduce it.
    for (const forbidden of ["items-start", "self-start", "h-fit", "items-end"]) {
      expect(grid.className).not.toContain(forbidden);
    }
  });

  it("keeps the approved container ladder and the query container on an ancestor", () => {
    expect(analyticsRowSource).toContain("@container/analytics");
    expect(analyticsRowSource).toContain("@min-[900px]/analytics:grid-cols-2");
    expect(analyticsRowSource).toContain(
      "@min-[1320px]/analytics:grid-cols-[minmax(0,340fr)_minmax(0,592fr)_minmax(0,388fr)]",
    );

    const { container } = render(
      <DashboardAnalyticsRow>
        <div data-panel="a" />
        <div data-panel="b" />
      </DashboardAnalyticsRow>,
    );
    const grid = container.querySelector("[data-dashboard-analytics]") as HTMLElement;
    const wrapper = container.querySelector(".\\@container\\/analytics") as HTMLElement;
    expect(wrapper.contains(grid)).toBe(true);
    expect(grid).not.toBe(wrapper);
  });

  it("spans the distribution across both columns in the two-column range only", () => {
    // Two-column rows are the most common desktop state (an expanded sidebar at
    // 1440px leaves 1136px). Without the span the second row is half empty.
    expect(analyticsRowSource).toContain("@min-[900px]/analytics:[&>*:nth-child(3)]:col-span-2");
    // ...and the three-column template must get its own column back.
    expect(analyticsRowSource).toContain("@min-[1320px]/analytics:[&>*:nth-child(3)]:col-span-1");
  });

  it("gives the panel body the leftover height so the card is not left with dead space", () => {
    expect(topContributorsSource).toContain("flex-1");
    expect(topContributorsSource).toContain("justify-center");
    // The height comes from the grid, never from a fixed card height.
    expect(topContributorsSource).not.toMatch(/h-\[\d+px\]/);
    expect(analyticsRowSource).toContain("min-h-[300px]");
    expect(analyticsRowSource).not.toMatch(/(?:^|\s|:)h-\[\d+px\]/m);
  });

  it("keeps every panel shrinkable so nothing can force horizontal overflow", () => {
    const { container } = renderRow(contributorState());
    for (const panel of analyticsPanels(container)) {
      expect(panel.className).toContain("min-w-0");
    }
  });

  it("keeps Top Contributors, Completion Trends, Task Status Distribution in order", () => {
    const { container } = renderRow(contributorState());
    const panels = analyticsPanels(container);

    expect(panels).toHaveLength(3);
    expect(panels[0].querySelector("h3")).toHaveTextContent("Top Contributors");
    expect(panels[1].querySelector("h3")).toHaveTextContent("Completion Trends");
    expect(panels[2].querySelector("h3")).toHaveTextContent("Task Status Distribution");
  });
});

describe("the empty Top Contributors state fills its share of the row honestly", () => {
  const emptyState = () =>
    renderRow(contributorState(makeTopContributors([], { eligibleMemberCount: 0 })));

  it("renders a composed empty state with the same factual message", () => {
    const { container } = emptyState();
    const panel = container.querySelector("[data-top-contributors]") as HTMLElement;
    const empty = panel.querySelector("[data-top-contributors-empty]") as HTMLElement;

    expect(empty).toBeInTheDocument();
    expect(screen.getByText("No contributors yet for this period.")).toBeInTheDocument();
    expect(
      screen.getByText("Contributors appear here once a task is completed in this window."),
    ).toBeInTheDocument();
    // The composed state centres its content and fills the body it was given.
    expect(empty.className).toContain("flex-1");
    expect(empty.className).toContain("justify-center");
    expect(empty.className).toContain("text-center");
    // A restrained decorative well, and nothing that implies a real ranking.
    const well = empty.querySelector("span[aria-hidden='true']");
    expect(well).not.toBeNull();
    expect(well!.className).toContain("rounded-full");
    expect(well!.querySelector("svg")).not.toBeNull();
  });

  it("invents no contributor, rank, avatar, count or percentage", () => {
    const { container } = emptyState();
    const panel = container.querySelector("[data-top-contributors]") as HTMLElement;

    expect(panel.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(0);
    expect(panel.querySelectorAll("[data-rank]")).toHaveLength(0);
    expect(panel.querySelectorAll("[data-contributor-pedestal]")).toHaveLength(0);
    expect(panel.querySelectorAll("[data-contributor-count]")).toHaveLength(0);
    expect(panel.textContent).not.toMatch(/\d+\s*%/);
    expect(panel.textContent).not.toMatch(/\b(1st|2nd|3rd)\b/i);
    // A measured zero is never phrased as a failure or as unavailable data.
    expect(panel.textContent).not.toMatch(/unavailable/i);
    // The only number is the accurately-labelled eligible count.
    expect(within(panel).getByText("0 eligible")).toBeInTheDocument();
  });

  it("keeps the eligible count truthful when members exist but none qualified", () => {
    const { container } = renderRow(
      contributorState(makeTopContributors([], { eligibleMemberCount: 4 })),
    );
    const panel = container.querySelector("[data-top-contributors]") as HTMLElement;
    expect(within(panel).getByText("4 eligible")).toBeInTheDocument();
    expect(panel.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(0);
  });
});

describe("the populated podium is preserved", () => {
  it.each([1, 2, 3])("renders a real %i-contributor ranking", (count) => {
    const { container } = renderRow(
      contributorState(makeTopContributors(entries(count), { eligibleMemberCount: count })),
    );
    const panel = container.querySelector("[data-top-contributors]") as HTMLElement;
    const rendered = [...panel.querySelectorAll("[data-top-contributor-entry]")];

    expect(rendered).toHaveLength(count);
    expect(rendered.map((li) => li.getAttribute("data-rank"))).toEqual(
      Array.from({ length: count }, (_, index) => String(index + 1)),
    );
    // The real completed-task counts survive, in backend rank order.
    expect(rendered.map((li) => li.querySelector("[data-contributor-count]")!.textContent)).toEqual(
      entries(count).map((entry) => String(entry.completedTasks)),
    );
    // No pedestal exists for a rank that was not returned.
    expect(panel.querySelectorAll("[data-contributor-pedestal]")).toHaveLength(count);
  });

  it("keeps the podium container query and the semantic list order", () => {
    const { container } = renderRow(contributorState());
    const list = container.querySelector("[data-top-contributors] ol[role='list']") as HTMLElement;

    expect(list).toBeInTheDocument();
    expect(list.className).toContain("@min-[270px]/podium:grid-cols-3");
    expect(
      [...list.querySelectorAll("[data-top-contributor-entry]")].map((li) =>
        li.getAttribute("data-rank"),
      ),
    ).toEqual(["1", "2", "3"]);
  });

  it("renders only the backend-provided top three when more members are eligible", () => {
    const { container } = renderRow(
      contributorState(makeTopContributors(makeThreeContributors(), { eligibleMemberCount: 7 })),
    );
    const panel = container.querySelector("[data-top-contributors]") as HTMLElement;

    // The backend sends a truncated top three; the panel must not invent ranks 4+.
    expect(panel.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(3);
    expect(panel.querySelectorAll("[data-contributor-pedestal]")).toHaveLength(3);
    expect(within(panel).getByText("7 eligible")).toBeInTheDocument();
  });

  it("keeps a Member's own contribution instead of a ranking", () => {
    const { container } = render(
      <MemberDashboard
        overview={makeMemberOverview()}
        trends={makeTrends()}
        topContributors={contributorState(makeMemberTopContributors())}
      />,
    );
    const panel = container.querySelector("[data-top-contributors]") as HTMLElement;

    expect(panel.querySelector("[data-top-contributor-self]")).toBeInTheDocument();
    expect(panel.querySelector("h3")).toHaveTextContent("Your Contribution");
    expect(panel.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(0);
    expect(panel.querySelectorAll("[data-contributor-self-metric]")).toHaveLength(4);
  });
});

describe("loading and error stay distinct from a measured zero", () => {
  it("shows skeletons while the leaderboard is loading", () => {
    const { container } = renderRow({
      contributors: null,
      loading: true,
      error: null,
      refresh: vi.fn(),
    });
    const panel = container.querySelector("[data-top-contributors]") as HTMLElement;

    const skeleton = panel.querySelector("[data-top-contributors-loading]") as HTMLElement;
    expect(skeleton).toBeInTheDocument();
    expect(skeleton).toHaveAttribute("aria-busy", "true");
    expect(panel.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(0);
    expect(panel.querySelector("[data-top-contributors-empty]")).toBeNull();
  });

  it("reports a failed request with its own retry and no fabricated podium", () => {
    const refresh = vi.fn();
    const { container } = renderRow({
      contributors: null,
      loading: false,
      error: new Error("boom"),
      refresh,
    });
    const panel = container.querySelector("[data-top-contributors]") as HTMLElement;

    expect(panel.querySelector("[data-top-contributors-error]")).toBeInTheDocument();
    expect(panel.querySelector("[data-top-contributors-empty]")).toBeNull();
    expect(panel.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(0);
    expect(panel.querySelector("[data-top-contributors-retry]")).toBeInTheDocument();
  });
});

describe("the charts are aligned, not rebuilt", () => {
  it("keeps the nine-status legend and the ring inside the distribution panel", () => {
    const { container } = renderRow(contributorState());
    const panel = container.querySelector("[data-status-distribution]") as HTMLElement;

    expect(panel.querySelectorAll("li")).toHaveLength(9);
    expect(panel.querySelector("[data-status-ring]")).toBeInTheDocument();
    expect(panel.textContent).toMatch(/Revision Required/);
    expect(panel.textContent).toMatch(/Cancelled/);
    // The donut geometry is untouched by this batch.
    expect(statusSource).toContain("const OUTER_R = 84");
    expect(statusSource).toContain("const INNER_R = 59");
    // UI-LAYOUT-G1: the ring itself is drawn by the shared component, so the
    // geometry is asserted on the rendered SVG, which is the stronger check.
    expect(panel.querySelector('[data-status-ring] svg[viewBox="0 0 168 168"]')).not.toBeNull();
  });

  it("caps the legend only when the card spans a wide row", () => {
    // The full-width spanned card must not stretch each legend row until the label
    // and the count drift apart; the cap is a container query on the card itself.
    expect(statusSource).toContain("@min-[720px]/status:max-w-[520px]");
    const { container } = renderRow(contributorState());
    const panel = container.querySelector("[data-status-distribution]") as HTMLElement;
    const legend = panel.querySelector("ul") as HTMLElement;
    // At the normal three-column width the cap is inert (a query, not a fixed width).
    expect(legend.className).not.toMatch(/(^|\s)max-w-\[/);
  });

  it("keeps the 7/30/90-day control and the single completed-tasks series", () => {
    render(
      <CompletionTrendChart
        points={makeTrends().completionTrend}
        days={7}
        onDaysChange={vi.fn()}
      />,
    );

    for (const label of ["7 Days", "30 Days", "90 Days"]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
    expect(trendSource).toContain("calculateBarPercent");
    expect(trendSource).not.toMatch(/stacked|secondSeries|percentageAxis/i);
  });

  it("keeps the chart body flexible so it centres in a stretched card", () => {
    expect(trendSource).toContain("flex-1 flex-col justify-center");
  });
});

describe("VP5-A and the styling boundary are untouched", () => {
  it("keeps the executive KPI row and renders no operational disclosure", () => {
    const { container } = renderRow(contributorState());
    expect(container.querySelectorAll("[data-exec-kpi-card]")).toHaveLength(4);
    expect(container.querySelector("[data-operational-details]")).toBeNull();
  });

  it("adds no stylesheet, module import, @apply or inline presentation style", () => {
    for (const text of [analyticsRowSource, topContributorsSource, statusSource, trendSource]) {
      expect(text).not.toMatch(/@apply/);
      expect(text).not.toMatch(/from\s+["'][^"']*\.module\.css["']/);
      expect(text).not.toMatch(/\bstyled\./);
      expect(text).not.toMatch(/style=\{\{/);
    }
  });

  it("leaves the semantic status colours alone while dropping the header plate", () => {
    // The green completion colour and the per-status palette are semantic, not
    // decoration, so no header restyle may neutralise them. They live in
    // `constants/colors.ts` - the chart component only ever *read* them, so that
    // is where this contract belongs.
    const colors = readFileSync(
      path.resolve(import.meta.dirname, "../../../../constants/colors.ts"),
      "utf8",
    );
    expect(colors).toMatch(/COMPLETED:\s*"#10B981"/);
    expect(colors).toMatch(/APPROVED:\s*"#10B981"/);

    // UI-D05-VP5-E1-R1: the header glyph is decorative and, per the owner
    // reference, is a bare `text-ink` glyph beside the heading - no tinted plate,
    // no rounded well, no glow. The literal emerald header tint must be gone.
    expect(statusSource).not.toMatch(/rgba\(16,\s*185,\s*129/);
    expect(statusSource).not.toContain("bg-[rgba(16,185,129,0.12)]");
    for (const text of [topContributorsSource, statusSource, trendSource]) {
      expect(text).toContain("flex size-6 shrink-0 items-center justify-center text-ink");
      expect(text).not.toContain("size-9");
      expect(text).not.toContain("rounded-[10px]");
      expect(text).not.toContain("bg-brand/12");
    }
  });
});
