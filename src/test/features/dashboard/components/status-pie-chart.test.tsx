import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusPieChart } from "@/features/dashboard/components/KpiGrid/StatusPieChart";
import { TaskStatusBreakdown } from "@/features/dashboard/components/BreakdownCards/BreakdownCards";
import { fixtureStatusCounts } from "@/test/support/fixtures/dashboard";

/** The legend row whose count reads exactly `text` ("10 tasks", unit spoken only). */
const legendCount = (row: Element): string =>
  row.querySelector("[data-status-legend-count]")?.textContent ?? "";

/**
 * Task Status Distribution composition (UI-D05-C1c, corrected in UI-D05-C1c-R2).
 *
 * The panel is compact because the donut and the legend share one wrapped row,
 * not because any value was dropped. Styling is now Tailwind v4 utilities in TSX,
 * so these tests guard two things that a class rename alone would not prove:
 * the rendered data and accessibility contract is unchanged, and the migrated
 * chart files no longer read the legacy CSS Module.
 */

const chartFile = (name: string): string =>
  readFileSync(
    path.resolve(import.meta.dirname, "../../../../features/dashboard/components/KpiGrid", name),
    "utf8",
  );

describe("Task Status Distribution content", () => {
  it("keeps one legend row per status with its count and share", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(9);

    const completed = rows.find((row) => row.textContent?.includes("Completed"))!;
    // 10 of 18 rendered tasks is 55.56%. UI-D05-B allocates whole percentages by
    // largest remainder, so the printed share is 55 and the four shares total 100.
    expect(legendCount(completed)).toBe("10 tasks");
    expect(within(completed).getByText("55%")).toBeInTheDocument();

    const pending = rows.find((row) => row.textContent?.includes("Pending"))!;
    expect(legendCount(pending)).toBe("1 task");
    expect(within(pending).getByText("6%")).toBeInTheDocument();

    const shares = rows.map((row) => Number(row.textContent?.match(/(\d+)%$/)?.[1]));
    expect(shares.reduce((sum, value) => sum + value, 0)).toBe(100);
  });

  it("announces the donut total without duplicating the visible rows", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    expect(screen.getByText("Task Status Distribution: 18 tasks")).toBeInTheDocument();
    // The ring itself is decorative: the same numbers are already in the list.
    const ring = document.querySelector("[data-status-distribution] svg");
    expect(ring).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps the status colour on a data-driven fill and never hides a label behind colour", () => {
    render(<TaskStatusBreakdown counts={fixtureStatusCounts} />);

    const slices = document.querySelectorAll(
      '[data-status-distribution] svg[viewBox="0 0 170 170"] path',
    );
    expect(slices).toHaveLength(5); // only statuses with a count are drawn
    for (const slice of slices) {
      expect(slice.getAttribute("fill")).toMatch(/^#/);
    }
    // Every status is spelled out, so colour is never the only signal.
    expect(screen.getByText("Revision Required")).toBeInTheDocument();
  });

  it("renders the zero state without NaN, fabricated percentages or a drawn ring", () => {
    const zeroed = Object.fromEntries(
      Object.keys(fixtureStatusCounts).map((key) => [key, 0]),
    ) as typeof fixtureStatusCounts;

    render(<TaskStatusBreakdown counts={zeroed} />);

    expect(screen.getByText("Awaiting Data")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(9);
    expect(screen.getAllByText("0%")).toHaveLength(9);
    expect(
      document.querySelector('[data-status-distribution] svg[viewBox="0 0 170 170"] path'),
    ).toBeNull();
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  });

  it("rounds percentages from the rendered total only", () => {
    render(
      <StatusPieChart
        items={[
          { key: "COMPLETED", label: "Completed", count: 3, color: "#15803d" },
          { key: "PENDING", label: "Pending", count: 1, color: "#b45309" },
        ]}
      />,
    );

    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
  });
});

describe("Task Status Distribution styling contract", () => {
  it("uses Tailwind utilities and no longer reads the legacy CSS Module", () => {
    for (const name of ["StatusPieChart.tsx", "StatusPieLegendItem.tsx", "StatusPieSvg.tsx"]) {
      const source = chartFile(name);
      expect(source, `${name} still imports the CSS Module`).not.toMatch(
        /from\s+["']\.\/KpiGrid\.module\.css["']/,
      );
      expect(source, `${name} still uses a CSS Module binding`).not.toMatch(/\bstyles\./);
    }
  });

  it("keeps the compact responsive composition in utilities", () => {
    const chart = chartFile("StatusPieChart.tsx");
    const svg = chartFile("StatusPieSvg.tsx");
    const legend = chartFile("StatusPieLegendItem.tsx");

    // Ring and legend share one wrapped row. UI-D05-C3-B6 grew the ring from
    // 136px to 148px, with a 168px step once the panel itself is wide enough -
    // both keyed to the panel, never to the viewport.
    expect(chart).toMatch(/grid-cols-1/);
    expect(chart).toMatch(/grid-cols-\[auto_minmax\(0,1fr\)\]/);
    expect(chart).toMatch(/@container\/status/);
    expect(svg).toMatch(/size-\[148px\]/);
    expect(svg).toMatch(/@min-\[310px\]\/status:size-\[162px\]/);

    // Rows stay single-line with aligned numeric columns.
    expect(legend).toMatch(/tabular-nums/);
    expect(legend).toMatch(/wrap-anywhere/);

    // Both themes and reduced motion are handled by variants, not new CSS.
    expect(chart).toMatch(/border-line/);
    // The legend moves beside the ring only once it can print whole words.
    expect(chart).toMatch(/@min-\[340px\]\/status:grid-cols-\[auto_minmax\(0,1fr\)\]/);
    expect(chart).toMatch(/motion-reduce:/);
  });
});
