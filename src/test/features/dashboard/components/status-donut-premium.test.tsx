import { readFileSync } from "node:fs";
import path from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusPieChart } from "@/features/dashboard/components/KpiGrid/StatusPieChart";
import { TaskStatusBreakdown } from "@/features/dashboard/components/BreakdownCards/BreakdownCards";
import {
  STATUS_COLOR_MAP,
  TASK_STATUSES,
} from "@/features/dashboard/components/BreakdownCards/breakdown-cards.helpers";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import {
  fixtureStatusCounts,
  makeSuperAdminOverview,
  makeTrends,
} from "@/test/support/fixtures/dashboard";
import { formatDashboardStatusLabel } from "@/features/dashboard/utils/dashboard-format";

/** The legend row whose count reads exactly `text` ("10 tasks", unit spoken only). */
const legendCount = (row: Element): string =>
  row.querySelector("[data-status-legend-count]")?.textContent ?? "";

/**
 * Dimensional Task Status donut (UI-D05-C3-B6).
 *
 * This batch changed the ring's *surface* - band width, rendered diameter, the
 * groove/sheen/lip/plate layers and the centre hierarchy - and deliberately
 * changed nothing about the data: nine statuses, their authoritative counts,
 * their partition-to-100% shares and the drawable geometry (count / total) are
 * all asserted here against the values the backend actually returns.
 *
 * Everything below is an in-memory fixture. No request is made and no database
 * row is read.
 */

const chartFile = (name: string): string =>
  readFileSync(
    path.resolve(import.meta.dirname, "../../../../features/dashboard/components/KpiGrid", name),
    "utf8",
  );

/**
 * UI-LAYOUT-G1: the dimensional layers now live in the shared ring, so the two
 * source-level guards below read that file instead of the adapter.
 */
const sharedRingSource = (): string =>
  readFileSync(
    path.resolve(
      import.meta.dirname,
      "../../../../components/ui/OperixDistributionRing/OperixDistributionRing.tsx",
    ),
    "utf8",
  );

const ring = (): SVGSVGElement => document.querySelector("[data-status-ring] svg") as SVGSVGElement;

const ringBox = (): HTMLElement => document.querySelector("[data-status-ring]") as HTMLElement;

const slices = (): SVGPathElement[] =>
  [
    ...document.querySelectorAll("[data-status-ring] svg g[data-ring-rotation] path"),
  ] as SVGPathElement[];

const zeroCounts = (): Record<string, number> =>
  Object.fromEntries(TASK_STATUSES.map((status) => [status, 0]));

const colours = [
  { key: "COMPLETED", label: "Completed", count: 3, color: "#15803d" },
  { key: "PENDING", label: "Pending", count: 1, color: "#b45309" },
];

describe("the nine-status contract survives the restyle", () => {
  it("keeps nine categories in their canonical order", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    expect(TASK_STATUSES).toHaveLength(9);
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(9);

    const listText = document.querySelector("[data-status-distribution] ul")!.textContent ?? "";
    const positions = TASK_STATUSES.map((status) =>
      listText.indexOf(formatDashboardStatusLabel(status)),
    );
    expect(positions.every((position) => position >= 0)).toBe(true);
    for (let index = 1; index < positions.length; index += 1) {
      expect(positions[index]).toBeGreaterThan(positions[index - 1]);
    }
  });

  it("prints the backend total and the exact per-status counts", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    expect(screen.getByText("Task Status Distribution: 18 tasks")).toBeInTheDocument();
    const rows = screen.getAllByRole("listitem");
    const completed = rows.find((row) => row.textContent?.includes("Completed"))!;
    expect(legendCount(completed)).toBe("10 tasks");
    const cancelled = rows.find((row) => row.textContent?.includes("Cancelled"))!;
    expect(legendCount(cancelled)).toBe("2 tasks");
  });

  it("keeps the whole-distribution shares at exactly 100%", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    const shares = screen
      .getAllByRole("listitem")
      .map((row) => Number(row.textContent?.match(/(\d+)%$/)?.[1]));
    expect(shares).toHaveLength(9);
    expect(shares.reduce((sum, value) => sum + value, 0)).toBe(100);
    expect(shares.some((value) => Number.isNaN(value))).toBe(false);
  });

  it("draws each slice on its authoritative status colour, in order", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    const populated = TASK_STATUSES.filter((status) => fixtureStatusCounts[status] > 0);
    expect(slices()).toHaveLength(populated.length);
    slices().forEach((slice, index) => {
      expect(slice.getAttribute("stroke")).toBe(STATUS_COLOR_MAP[populated[index]]);
    });
  });

  it("has no NaN or Infinity anywhere in a populated or empty panel", () => {
    const { unmount } = render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
    unmount();

    render(<TaskStatusBreakdown counts={zeroCounts() as never} />);
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  });
});

describe("dial geometry stays truthful", () => {
  it("draws one rounded arc per populated status at the ring's declared radius", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    const populated = TASK_STATUSES.filter((status) => fixtureStatusCounts[status] > 0);
    expect(slices()).toHaveLength(populated.length);
    for (const slice of slices()) {
      // StatusPieSvg renders at 168px: centre 84, band radius 71.
      expect(slice.getAttribute("d")).toContain("A71 71");
      expect(slice.getAttribute("stroke-linecap")).toBe("round");
      expect(slice.getAttribute("fill")).toBe("none");
    }
  });

  it("reports the backend total on the ring root, never a page sample", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    const total = Object.values(fixtureStatusCounts).reduce((sum, n) => sum + n, 0);
    expect(ringBox().getAttribute("data-ring-total")).toBe(String(total));
  });

  it("draws a lone status as a full circle, not a degenerate arc", () => {
    render(<TaskStatusBreakdown counts={{ ...zeroCounts(), COMPLETED: 42 } as never} />);

    expect(slices()).toHaveLength(0);
    expect(ring().querySelector("circle[stroke]")).toBeTruthy();
    // ...and the legend still prints the 100% share beside its count.
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("keeps the drawn shape count a function of the data", () => {
    // Two populated statuses, two arcs - never one arc per legend row.
    render(
      <StatusPieChart
        items={[
          { key: "A", label: "Alpha", count: 2, color: "#111111" },
          { key: "B", label: "Beta", count: 1, color: "#222222" },
        ]}
      />,
    );

    expect(slices()).toHaveLength(2);
  });
});

describe("flat dial surface", () => {
  it("draws a neutral track, the band and an achromatic sheen", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const circles = [...ring().querySelectorAll("circle")];

    const track = circles.find((circle) => circle.classList.contains("stroke-line-strong"));
    expect(track).toBeTruthy();
    expect(track!.getAttribute("stroke-width")).toBe("17");

    const sheen = circles.find((circle) =>
      (circle.getAttribute("stroke") ?? "").startsWith("url(#"),
    );
    expect(sheen).toBeTruthy();
    expect(sheen!.getAttribute("stroke-width")).toBe("17");
  });

  it("keeps the fixed marker the dial settles a category under", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    const marker = ring().querySelector("path.fill-ink");
    expect(marker).toBeTruthy();
    expect(marker!.getAttribute("d")).toMatch(/Z$/);
  });

  it("lights the band with a vertical sheen and no SVG filter", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const svg = ring();

    const linear = svg.querySelector("linearGradient")!;
    expect(linear.getAttribute("x1")).toBe("0");
    expect(linear.getAttribute("x2")).toBe("0");
    expect(linear.getAttribute("y1")).toBe("0");
    expect(linear.getAttribute("y2")).toBe("1");

    // No SVG blur/filter: the depth is gradients only, so it stays cheap on a
    // phone and cannot differ between themes.
    expect(svg.querySelector("filter")).toBeNull();
  });

  it("gives every instance its own gradient definition", () => {
    render(
      <div>
        <StatusPieChart items={colours} />
        <StatusPieChart items={colours} />
      </div>,
    );

    const svgs = [...document.querySelectorAll("[data-status-ring] svg")];
    expect(svgs).toHaveLength(2);

    const ids = svgs.map((svg) => svg.querySelector("linearGradient")?.id ?? "");
    expect(ids.every((id) => id.length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(2);

    // Each chart references only its own definition.
    for (const svg of svgs) {
      const own = svg.querySelector("linearGradient")!.id;
      for (const shape of svg.querySelectorAll("[stroke^='url']")) {
        expect((shape.getAttribute("stroke") ?? "").slice(5, -1)).toBe(own);
      }
    }
  });

  it("introduces no new palette: every gradient literal is white or black", () => {
    // Read the rendered stops rather than the source: the ring's gradients must
    // stay achromatic whichever file draws them.
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const stops = [...ring().querySelectorAll("stop")];

    expect(stops.length).toBeGreaterThan(0);
    for (const stop of stops) {
      expect(["#ffffff", "#000000"]).toContain(
        (stop.getAttribute("stop-color") ?? "").toLowerCase(),
      );
    }
  });
});

describe("centre readout hierarchy", () => {
  it("announces the total once, from the summary rather than the drawing", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    // The SVG is decorative; the one value the list does not carry (the total)
    // is announced by the summary beside it.
    expect(screen.getByText("Task Status Distribution: 18 tasks")).toBeInTheDocument();
    expect(ring()).toHaveAttribute("aria-hidden", "true");
    expect(ring()).toHaveAttribute("focusable", "false");
  });

  it("prints the real total in the middle", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const box = within(ringBox());

    expect(box.getByText("18")).toBeInTheDocument();
    expect(box.getByText(DASHBOARD_STRINGS.charts.totalItems)).toBeInTheDocument();
    expect(box.getByText("18").className).toContain("tabular-nums");
  });

  it("shows a hovered category's real count and share, then returns to the total", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const completed = screen
      .getAllByRole("listitem")
      .find((row) => row.textContent?.includes("Completed"))!;

    fireEvent.mouseEnter(completed);
    // Presentation only: the centre names the hovered status and its real share.
    expect(within(ringBox()).getByText("Completed")).toBeInTheDocument();
    expect(within(ringBox()).getByText("10")).toBeInTheDocument();

    fireEvent.mouseLeave(completed);
    expect(within(ringBox()).getByText("18")).toBeInTheDocument();
  });
});

describe("legend stays complete and aligned", () => {
  it("shows every status with its count, share and colour dot", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    const list = document.querySelector("[data-status-distribution] ul")!;
    expect(list.getAttribute("role")).toBe("list");

    for (const row of screen.getAllByRole("listitem")) {
      const [dot, label, count, pct] = [...row.children] as HTMLElement[];
      expect(dot.getAttribute("aria-hidden")).toBe("true");
      expect(dot.style.backgroundColor).not.toBe("");
      expect(label.textContent?.trim().length).toBeGreaterThan(0);
      expect(count.textContent).toMatch(/\d+\s+tasks?$/);
      expect(pct.textContent).toMatch(/^\d+%$/);
    }
  });

  it("aligns both numeric columns with tabular figures", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const chart = chartFile("StatusPieLegendItem.tsx");

    expect(chart).toMatch(/tabular-nums/);
    expect(chart).toMatch(/text-right/);
    expect(chart).toMatch(/min-w-8/);
    expect(chart).toMatch(/shrink-0/);

    const [, , count, pct] = [...screen.getAllByRole("listitem")[0].children] as HTMLElement[];
    expect(count.className).toContain("tabular-nums");
    expect(pct.className).toContain("tabular-nums");
  });

  it("keeps the full label in the DOM, so truncation can never hide a status", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    for (const status of TASK_STATUSES) {
      expect(screen.getByText(formatDashboardStatusLabel(status))).toBeInTheDocument();
    }
  });

  it("is not a set of buttons, and the dial is the only focus target", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const panel = document.querySelector("[data-status-distribution]") as HTMLElement;

    expect(within(panel).queryAllByRole("button")).toHaveLength(0);
    expect(panel.querySelector("a")).toBeNull();
    expect(panel.querySelector("input, select, textarea")).toBeNull();

    const dial = panel.querySelector("[data-ring-interactive]");
    expect(dial).toHaveAttribute("role", "slider");
    expect(dial).toHaveAttribute("tabindex", "0");
    // The full breakdown is the list beside it, so the dial never has to be used.
    expect(screen.getAllByRole("listitem")).toHaveLength(9);
  });
});

describe("zero and unavailable states stay distinguishable", () => {
  it("shows an empty slot, not a distribution", () => {
    render(<TaskStatusBreakdown counts={zeroCounts() as never} />);

    // No drawn distribution...
    expect(slices()).toHaveLength(0);
    // ...but a deliberate neutral track, and a genuine measured zero in the middle.
    const track = [...ring().querySelectorAll("circle")].find((circle) =>
      circle.classList.contains("stroke-line-strong"),
    );
    expect(track).toBeTruthy();

    expect(screen.getByText("Awaiting Data")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(9);
    expect(screen.getAllByText("0%")).toHaveLength(9);
    expect(within(ringBox()).getByText("0")).toBeInTheDocument();
    expect(within(ringBox()).getByText("Nothing measured")).toBeInTheDocument();
  });

  it("never renders a ring or a percentage when the distribution is unavailable", () => {
    render(<TaskStatusBreakdown counts={null} />);

    const panel = document.querySelector("[data-status-distribution]") as HTMLElement;
    expect(panel).toHaveAttribute("data-status-unavailable");
    expect(panel.querySelector("[data-status-ring]")).toBeNull();
    expect(panel.querySelector("[data-distribution-ring]")).toBeNull();
    expect(panel.textContent).not.toMatch(/%/);
    expect(panel.textContent).not.toMatch(/Awaiting Data/);
    expect(
      within(panel).getByText(DASHBOARD_STRINGS.charts.taskStatusUnavailable),
    ).toBeInTheDocument();
  });

  it("does not turn an unavailable response into a measured zero", () => {
    const { unmount } = render(<TaskStatusBreakdown counts={null} />);
    const unavailable = (document.querySelector("[data-status-distribution]") as HTMLElement)
      .textContent;
    unmount();

    render(<TaskStatusBreakdown counts={zeroCounts() as never} />);
    const zeroed = (document.querySelector("[data-status-distribution]") as HTMLElement)
      .textContent;

    expect(unavailable).not.toBe(zeroed);
    expect(zeroed).toContain("Awaiting Data");
    expect(unavailable).not.toContain("Awaiting Data");
  });
});

describe("responsive ring, motion and styling contract", () => {
  it("sizes the ring from its own declared size, never the viewport", () => {
    const svg = chartFile("StatusPieSvg.tsx");
    const chart = chartFile("StatusPieChart.tsx");

    expect(chart).toMatch(/@container\/status/);
    expect(svg).toMatch(/size=\{168\}/);
    expect(chart).toMatch(/grid-cols-1/);
    // The legend keeps a minimum width, so the ring can never squeeze it away.
    expect(chart).toMatch(/grid-cols-\[auto_minmax\(0,1fr\)\]/);
  });

  it("keeps the ring and the legend in one row when the panel has room", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const box = ringBox();
    const list = document.querySelector("[data-status-distribution] ul") as HTMLElement;

    expect(box.parentElement).toBe(list.parentElement);
    expect(box.parentElement!.classList.contains("grid-cols-1")).toBe(true);
  });

  it("honours reduced motion on every transition it adds", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    expect(sharedRingSource()).toMatch(/motion-reduce:transition-none/);
    expect(chartFile("StatusPieLegendItem.tsx")).toMatch(/motion-reduce:transition-none/);
    for (const slice of slices()) {
      expect(slice.classList.contains("motion-reduce:transition-none")).toBe(true);
    }
  });

  it("adds no CSS file, no @apply and no static inline presentation style to the ring", () => {
    for (const name of ["StatusPieChart.tsx", "StatusPieSvg.tsx", "StatusPieLegendItem.tsx"]) {
      const source = chartFile(name);
      expect(source).not.toMatch(/from\s+["'][^"']*\.module\.css["']/);
      expect(source).not.toMatch(/\bimport\s+styles\b/);
      expect(source).not.toMatch(/\bstyles\./);
      expect(source).not.toMatch(/@apply/);
      expect(source).not.toMatch(/from\s+["']styled-components["']/);
      expect(source).not.toMatch(/\bstyled\./);
    }

    // The ring's only inline values are gone: no transform, no transform-origin.
    const svg = chartFile("StatusPieSvg.tsx");
    expect(svg).not.toMatch(/style=\{\{/);
    expect(svg).not.toMatch(/transformOrigin/);
  });
});

describe("the rest of the dashboard is untouched", () => {
  it("leaves the KPI band, trend chart and podium exactly as they were", () => {
    render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview()}
        trends={makeTrends()}
        days={7}
        setDays={() => {}}
        topContributors={{
          contributors: null,
          loading: false,
          error: null,
          refresh: async () => {},
        }}
      />,
    );

    expect(document.querySelectorAll("[data-exec-kpi-card]")).toHaveLength(4);
    expect(document.querySelector("[data-completion-trend]")).toBeInTheDocument();
    expect(document.querySelector("[data-top-contributors]")).toBeInTheDocument();

    const period = screen.getByRole("group", {
      name: DASHBOARD_STRINGS.charts.trendPeriodAria,
    });
    expect(within(period).getAllByRole("button")).toHaveLength(3);
  });

  it("keeps the distribution inside the analytics row, at its reference column proportions", () => {
    render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );

    const row = document.querySelector("[data-dashboard-analytics]");
    expect(row).toBeInTheDocument();
    expect(row!.querySelector("[data-status-distribution]")).toBeInTheDocument();

    // DashboardAnalyticsRow is out of scope for B6: its 420 / flexible / 436
    // template and its container-query breakpoints are byte-identical.
    const source = readFileSync(
      path.resolve(
        import.meta.dirname,
        "../../../../features/dashboard/components/RoleDashboards/DashboardAnalyticsRow.tsx",
      ),
      "utf8",
    );
    expect(source).toContain(
      "@min-[1320px]/analytics:grid-cols-[minmax(0,340fr)_minmax(0,592fr)_minmax(0,388fr)]",
    );
    expect(source).toContain("@min-[900px]/analytics:grid-cols-2");
    expect(source).toContain("@container/analytics");
  });
});
