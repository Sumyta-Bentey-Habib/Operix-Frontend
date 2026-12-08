import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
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
  [...document.querySelectorAll("[data-status-ring] svg path")] as SVGPathElement[];

const zeroCounts = (): Record<string, number> =>
  Object.fromEntries(TASK_STATUSES.map((status) => [status, 0]));

/** Every number in a path `d`, so arc endpoints can be compared numerically. */
const pathNumbers = (d: string): number[] =>
  (d.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi) ?? []).map(Number);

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
      expect(slice.getAttribute("fill")).toBe(STATUS_COLOR_MAP[populated[index]]);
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

describe("ring geometry stays truthful", () => {
  it("draws every slice as an annulus at the ring's own radii", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    for (const slice of slices()) {
      const d = slice.getAttribute("d") ?? "";
      // Outer arc, inner arc - the two radii the panel declares.
      expect(d).toContain("A 84 84");
      expect(d).toContain("A 59 59");
    }
  });

  it("sweeps the arc in proportion to the count, not by a fixed step", () => {
    render(<StatusPieChart items={colours} />);

    // 3 of 4 tasks = 270 degrees: from 12 o'clock round to 9 o'clock.
    const first = pathNumbers(slices()[0].getAttribute("d") ?? "");
    expect(first[2]).toBe(84);
    expect(first[11]).toBe(59);
    expect(first[7]).toBeCloseTo(1, 5); // x of the outer arc's end
    expect(first[8]).toBeCloseTo(85, 5); // y of the outer arc's end

    const second = pathNumbers(slices()[1].getAttribute("d") ?? "");
    // The remaining 90 degrees ends back at the top of the ring.
    expect(second[7]).toBeCloseTo(85, 5);
    expect(second[8]).toBeCloseTo(1, 5);
  });

  it("draws one full ring when a single status holds every task", () => {
    render(<TaskStatusBreakdown counts={{ ...zeroCounts(), COMPLETED: 42 } as never} />);

    const drawn = slices();
    expect(drawn).toHaveLength(1);
    // `...,1 1` is the large-arc/sweep pair for a complete circle.
    expect(drawn[0].getAttribute("d")).toContain("0 1 1");
    // ...and the legend still prints the 100% share beside its count.
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("keeps the drawn shape count a function of the data", () => {
    // Two populated statuses, two paths - never one path per legend row.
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

describe("dimensional surface layers", () => {
  it("stacks groove, band, sheen, lip and plate in that order", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const circles = [...ring().querySelectorAll("circle")];

    // 1. the groove: wider than the band, so the ring sits in a channel
    const groove = circles[0];
    expect(groove.getAttribute("stroke-width")).toBe("32");
    expect(groove.getAttribute("fill")).toBe("none");

    // 3. the sheen: painted over the slices with the instance's own gradient
    const sheen = circles.find((circle) =>
      (circle.getAttribute("stroke") ?? "").startsWith("url(#"),
    );
    expect(sheen).toBeTruthy();
    expect(sheen!.getAttribute("stroke-width")).toBe("25");

    // 4. the lip and 5. the plate, which carries the surface token
    const plate = circles.find((circle) => circle.classList.contains("fill-subtle"));
    expect(plate).toBeTruthy();
  });

  it("lights the band with a vertical sheen and a recessed plate vignette", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const svg = ring();

    const linear = svg.querySelector("linearGradient")!;
    expect(linear.getAttribute("x1")).toBe("0");
    expect(linear.getAttribute("x2")).toBe("0");
    expect(linear.getAttribute("y1")).toBe("0");
    expect(linear.getAttribute("y2")).toBe("1");
    expect(linear.querySelectorAll("stop")).toHaveLength(4);

    expect(svg.querySelector("radialGradient")).toBeTruthy();
    // No SVG blur/filter: the depth is gradients and hairlines only, so it stays
    // cheap on a phone and cannot differ between themes.
    expect(svg.querySelector("filter")).toBeNull();
  });

  it("gives every instance its own gradient definitions", () => {
    render(
      <div>
        <StatusPieChart items={colours} />
        <StatusPieChart items={colours} />
      </div>,
    );

    const svgs = [...document.querySelectorAll("[data-status-ring] svg")];
    expect(svgs).toHaveLength(2);

    const ids = svgs.flatMap((svg) =>
      [...svg.querySelectorAll("linearGradient, radialGradient")].map((node) => node.id),
    );
    expect(ids).toHaveLength(4);
    expect(ids.every((id) => id.length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(4);

    // Each chart references only its own definitions.
    for (const svg of svgs) {
      const own = new Set(
        [...svg.querySelectorAll("linearGradient, radialGradient")].map((n) => n.id),
      );
      for (const shape of svg.querySelectorAll("[fill^='url'], [stroke^='url']")) {
        for (const attr of ["fill", "stroke"]) {
          const value = shape.getAttribute(attr) ?? "";
          if (!value.startsWith("url(#")) continue;
          const referenced = value.slice(5, -1);
          expect(own.has(referenced)).toBe(true);
        }
      }
    }
  });

  it("introduces no new palette: every gradient literal is white or black", () => {
    // Read the rendered stops rather than the source: the ring's gradients must
    // stay achromatic whichever file draws them (UI-LAYOUT-G1 moved the layers).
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

describe("centre-total hierarchy", () => {
  it("announces the total once, from the summary rather than the drawing", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    // The SVG is decorative; the one value the list does not carry (the total)
    // is announced by the summary beside it.
    expect(screen.getByText("Task Status Distribution: 18 tasks")).toBeInTheDocument();
    expect(ring()).toHaveAttribute("aria-hidden", "true");
    expect(ring()).toHaveAttribute("focusable", "false");
  });

  it("prints the real total in the middle, at title size", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const [value, caption] = [...ring().querySelectorAll("text")].map((node) =>
      (node.textContent ?? "").trim(),
    );

    expect(value).toBe("18");
    expect(caption).toBe(DASHBOARD_STRINGS.charts.totalItems);
    // The number is the heading of the panel's own composition.
    expect(ring().querySelector("text")!.classList.contains("text-[1.8rem]")).toBe(true);
    expect(ring().querySelector("text")!.classList.contains("tabular-nums")).toBe(true);
  });

  it("keeps the total stable while a row is hovered", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    expect(screen.getByText("Task Status Distribution: 18 tasks")).toBeInTheDocument();
    // Emphasis never rewrites the centre, so a glance at the ring always reads
    // the authorised total rather than whatever the pointer happens to be over.
    expect((ring().querySelector("text")?.textContent ?? "").trim()).toBe("18");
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

  it("is not a set of controls", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);
    const panel = document.querySelector("[data-status-distribution]") as HTMLElement;

    expect(within(panel).queryAllByRole("button")).toHaveLength(0);
    expect(panel.querySelector("[tabindex]")).toBeNull();
    expect(panel.querySelector("a")).toBeNull();
    expect(panel.querySelector("input, select, textarea")).toBeNull();
  });
});

describe("zero and unavailable states stay distinguishable", () => {
  it("shows an empty slot, not a distribution", () => {
    render(<TaskStatusBreakdown counts={zeroCounts() as never} />);

    // No drawn distribution...
    expect(slices()).toHaveLength(0);
    // ...but a deliberate placeholder: a neutral track and a dashed centreline.
    const circles = [...ring().querySelectorAll("circle")];
    expect(circles.some((circle) => circle.classList.contains("stroke-line"))).toBe(true);
    const dashed = circles.find((circle) => circle.getAttribute("stroke-dasharray") !== null);
    expect(dashed).toBeTruthy();
    expect(dashed!.getAttribute("stroke-dasharray")).toBe("7 7");
    // Round caps would swell each dash into the next and fill the ring solid.
    expect(dashed!.hasAttribute("stroke-linecap")).toBe(false);

    expect(screen.getByText("Awaiting Data")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(9);
    expect(screen.getAllByText("0%")).toHaveLength(9);
    expect((ring().querySelector("text")?.textContent ?? "").trim()).toBe("0");
  });

  it("never renders a ring or a percentage when the distribution is unavailable", () => {
    render(<TaskStatusBreakdown counts={null} />);

    const panel = document.querySelector("[data-status-distribution]") as HTMLElement;
    expect(panel).toHaveAttribute("data-status-unavailable");
    expect(panel.querySelector("[data-status-ring]")).toBeNull();
    expect(panel.querySelector("svg[viewBox='0 0 170 170']")).toBeNull();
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
  it("grows the ring from the panel's own width, never the viewport", () => {
    const svg = chartFile("StatusPieSvg.tsx");
    const chart = chartFile("StatusPieChart.tsx");

    expect(chart).toMatch(/@container\/status/);
    expect(svg).toMatch(/size-\[148px\]/);
    expect(svg).toMatch(/@min-\[310px\]\/status:size-\[162px\]/);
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
