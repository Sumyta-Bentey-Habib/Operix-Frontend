import { readFileSync } from "node:fs";
import path from "node:path";
import { render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ManagementReportStatusBreakdown } from "@/features/dashboard/components/BreakdownCards/ManagementReportStatusBreakdown";
import { ActivePriorityBreakdown } from "@/features/dashboard/components/BreakdownCards/ActivePriorityBreakdown";
import { BreakdownProgressRow } from "@/features/dashboard/components/BreakdownCards/BreakdownProgressRow";
import { AdminDashboard } from "@/features/dashboard/components/RoleDashboards/AdminDashboard";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import {
  makeAdminOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
  makeTrends,
} from "@/test/support/fixtures/dashboard";
import type { ReportStatusCounts } from "@/features/dashboard/types/dashboard.types";
import type { TaskPriority } from "@/features/tasks/types/task.types";

/**
 * Lower operational row and its breakdown panels (UI-D05-VP5-D2).
 *
 * The row used to be `.modernBottomGrid` - a CSS-module grid that declared
 * `align-items: start`, so the shorter panel stopped early: bottoms differed by
 * 35.1px with five events and by 163.7px when the feed was empty. The two panels were
 * also built from a legacy module whose row was itself a bordered card inside a
 * bordered card.
 *
 * Two rules run through every case here:
 *
 * 1. the presentation changed and nothing else: the same statuses, the same counts,
 *    the same denominator, the same percentages, the same role scoping;
 * 2. a measured zero stays zero - no minimum fill, no invented category, no
 *    percentage that does not come from the payload.
 *
 * Real geometry (column widths, equal bottoms, sidebar reflow) is proven in the
 * real-browser gate; jsdom has no layout engine.
 */

const COMPONENT_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components",
);

const source = (relative: string) => readFileSync(path.join(COMPONENT_DIR, relative), "utf8");

const lowerRowSource = source("RoleDashboards/DashboardLowerRow.tsx");
const panelSource = source("BreakdownCards/BreakdownPanel.tsx");
const rowSource = source("BreakdownCards/BreakdownProgressRow.tsx");
const reportsSource = source("BreakdownCards/ManagementReportStatusBreakdown.tsx");
const prioritySource = source("BreakdownCards/ActivePriorityBreakdown.tsx");
const legacyBreakdownCss = source("BreakdownCards/BreakdownCards.module.css");
const legacyDashboardCss = source("DashboardAnalytics.module.css");

const breakdownSources = [panelSource, rowSource, reportsSource, prioritySource];

const lowerRow = (container: HTMLElement) =>
  container.querySelector("[data-dashboard-lower]") as HTMLElement | null;

const breakdownRows = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>("[data-breakdown-row]"),
];

const rowText = (row: HTMLElement) => ({
  label: row.querySelector("[data-breakdown-label]")?.textContent?.trim() ?? null,
  value:
    row.querySelector("[data-breakdown-value]")?.textContent?.replace(/\s+/g, " ").trim() ?? null,
  width: (row.querySelector("[data-breakdown-fill]") as HTMLElement | null)?.style.width ?? null,
});

/* Fixture report counts: 1 + 2 + 3 + 4 + 5 = 15 reports in total. */
const FIXTURE_TOTAL = 15;

describe("the lower row is Tailwind-owned and stretches", () => {
  it("renders two panels in one grid with no legacy module class", () => {
    const { container } = render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );
    const row = lowerRow(container) as HTMLElement;

    expect(row).toBeInTheDocument();
    expect(row.children).toHaveLength(2);
    expect(row.className).toContain("grid");
    expect(row.className).toContain("gap-[18px]");
    // The obsolete grid selector is not applied anywhere any more.
    expect(row.className).not.toContain("modernBottomGrid");
    expect(container.innerHTML).not.toContain("modernBottomGrid");
  });

  it("stacks below its own container width and goes two-up above it", () => {
    expect(lowerRowSource).toContain("grid-cols-1");
    expect(lowerRowSource).toContain("@min-[860px]/lower:grid-cols-2");
    expect(lowerRowSource).toContain("@container/lower");
    // Equal columns: the reference measures 669 vs 667 px, i.e. 1:1.
    expect(lowerRowSource).not.toMatch(/grid-cols-\[.+\]/);
    // Stretch is the grid default; `items-start` is what broke the row before.
    expect(lowerRowSource).not.toMatch(/items-start/);
    expect(lowerRowSource).not.toMatch(/items-center|items-end/);
    // No viewport breakpoint may decide this row's layout.
    expect(lowerRowSource).not.toMatch(/[^-\w](sm|md|lg|xl|2xl):/);
  });

  it("keeps the panel order: operational breakdown, then the feed", () => {
    const { container } = render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );
    const [first, second] = [...(lowerRow(container) as HTMLElement).children];

    expect(first).toHaveAttribute("data-breakdown-panel", "reports");
    expect(within(first as HTMLElement).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Management Reports Breakdown",
    );
    // The feed card *is* the second grid child, so it carries the marker itself.
    expect(second).toHaveAttribute("data-recent-activity", "");
    expect(within(second as HTMLElement).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Recent Activity",
    );
  });

  it("lets the panel body absorb the stretched height instead of stopping early", () => {
    // `flex-1 justify-between` on the list: the rows keep their size and the space
    // between them absorbs whatever the row hands the card.
    expect(panelSource).toContain("flex-1");
    expect(panelSource).toContain("justify-between");
    expect(panelSource).toContain("divide-y divide-line");
  });
});

describe("Management Reports Breakdown keeps every real value", () => {
  const counts: ReportStatusCounts = {
    DRAFT: 1,
    SUBMITTED: 2,
    UNDER_REVIEW: 3,
    REVISION_REQUIRED: 4,
    APPROVED: 5,
  };

  it("renders the five workflow statuses in their canonical order", () => {
    const { container } = render(<ManagementReportStatusBreakdown counts={counts} />);
    const rows = breakdownRows(container);

    expect(rows).toHaveLength(5);
    expect(rows.map((row) => rowText(row).label)).toEqual([
      "Draft",
      "Submitted",
      "Under Review",
      "Revision Required",
      "Approved",
    ]);
  });

  it("prints the exact count and the exact share of the same denominator", () => {
    const { container } = render(<ManagementReportStatusBreakdown counts={counts} />);

    // 1/15, 2/15, 3/15, 4/15, 5/15 rounded the way the helper rounds them.
    expect(breakdownRows(container).map(rowText)).toEqual([
      { label: "Draft", value: "1 (7%)", width: "7%" },
      { label: "Submitted", value: "2 (13%)", width: "13%" },
      { label: "Under Review", value: "3 (20%)", width: "20%" },
      { label: "Revision Required", value: "4 (27%)", width: "27%" },
      { label: "Approved", value: "5 (33%)", width: "33%" },
    ]);
  });

  it("renders an explanatory empty state for a measured zero total instead of zero rows", () => {
    const { container } = render(
      <ManagementReportStatusBreakdown
        counts={{ DRAFT: 0, SUBMITTED: 0, UNDER_REVIEW: 0, REVISION_REQUIRED: 0, APPROVED: 0 }}
        breakdown={{
          period: "2026-12",
          start: "2026-11-30T18:00:00.000Z",
          endExclusive: "2026-12-31T18:00:00.000Z",
          timezone: "Asia/Dhaka",
          total: 0,
          counts: {
            DRAFT: 0,
            SUBMITTED: 0,
            UNDER_REVIEW: 0,
            REVISION_REQUIRED: 0,
            APPROVED: 0,
          },
        }}
      />,
    );
    const rows = breakdownRows(container);

    expect(rows).toHaveLength(0);
    expect(container.querySelector("[data-breakdown-empty]")).toBeInTheDocument();
    expect(container.textContent).toContain("No management reports were created in 2026-12.");
    expect(container.textContent).toContain("Reports from earlier months remain stored");
  });

  it("prints the backend reporting window total alongside the status shares", () => {
    const { container } = render(
      <ManagementReportStatusBreakdown
        counts={counts}
        breakdown={{
          period: "2026-12",
          start: "2026-11-30T18:00:00.000Z",
          endExclusive: "2026-12-31T18:00:00.000Z",
          timezone: "Asia/Dhaka",
          total: FIXTURE_TOTAL,
          counts,
        }}
      />,
    );

    expect(container.textContent).toContain("2026-12 · 15 reports");
    expect(breakdownRows(container)).toHaveLength(5);
  });

  it("keeps a tiny share tiny and a full share full", () => {
    const { container } = render(
      <ManagementReportStatusBreakdown
        counts={{ DRAFT: 1, SUBMITTED: 1, UNDER_REVIEW: 1, REVISION_REQUIRED: 0, APPROVED: 997 }}
      />,
    );
    const rows = breakdownRows(container).map(rowText);

    // 1/1000 rounds to 0%, and the bar must agree with the printed label.
    expect(rows.slice(0, 3).map((row) => row.value)).toEqual(["1 (0%)", "1 (0%)", "1 (0%)"]);
    expect(rows.slice(0, 4).map((row) => row.width)).toEqual(["0%", "0%", "0%", "0%"]);
    expect(rows[4]).toEqual({ label: "Approved", value: "997 (100%)", width: "100%" });
  });

  it("never emits NaN, Infinity or an out-of-range width", () => {
    const hostile = {
      DRAFT: 3,
      SUBMITTED: 0,
      UNDER_REVIEW: 0,
      REVISION_REQUIRED: 0,
      APPROVED: 0,
    } as ReportStatusCounts;
    const { container } = render(<ManagementReportStatusBreakdown counts={hostile} />);

    for (const row of breakdownRows(container)) {
      const width = Number.parseFloat(rowText(row).width ?? "");
      expect(Number.isFinite(width)).toBe(true);
      expect(width).toBeGreaterThanOrEqual(0);
      expect(width).toBeLessThanOrEqual(100);
      expect(row.textContent).not.toMatch(/NaN|Infinity/);
    }

    // And the clamps hold for a percentage that arrives out of range.
    const { container: clamped } = render(
      <BreakdownProgressRow label="X" count={1} pct={NaN} color="#000" />,
    );
    expect(rowText(breakdownRows(clamped)[0]).width).toBe("0%");
    const { container: over } = render(
      <BreakdownProgressRow label="Y" count={1} pct={250} color="#000" />,
    );
    expect(rowText(breakdownRows(over)[0]).width).toBe("100%");
    const { container: under } = render(
      <BreakdownProgressRow label="Z" count={1} pct={-40} color="#000" />,
    );
    expect(rowText(breakdownRows(under)[0]).width).toBe("0%");
  });

  it("does not invent a category or a total the payload does not contain", () => {
    const { container } = render(
      <ManagementReportStatusBreakdown
        counts={{ DRAFT: 1, SUBMITTED: 2, UNDER_REVIEW: 3, REVISION_REQUIRED: 4, APPROVED: 5 }}
      />,
    );
    const text = container.textContent ?? "";

    expect(text).not.toMatch(/\b(On Track|At Risk|Off Track)\b/);
    expect(text).not.toMatch(/\b(95|99|68|22|11)\s*%/); // reference mock-up values
    expect(breakdownRows(container)).toHaveLength(5);
  });
});

describe("Active Tasks by Priority keeps every real value", () => {
  const counts: Record<TaskPriority, number> = { LOW: 5, MEDIUM: 11, HIGH: 8, URGENT: 3 };

  it("renders the four priorities in their canonical order", () => {
    const { container } = render(<ActivePriorityBreakdown counts={counts} />);
    const rows = breakdownRows(container);

    expect(rows).toHaveLength(4);
    expect(rows.map((row) => rowText(row).label)).toEqual(["Low", "Medium", "High", "Urgent"]);
    // 5+11+8+3 = 27
    expect(rows.map((row) => rowText(row).value)).toEqual([
      "5 (19%)",
      "11 (41%)",
      "8 (30%)",
      "3 (11%)",
    ]);
  });

  it("stays at zero when the priority population is empty", () => {
    const { container } = render(
      <ActivePriorityBreakdown counts={{ LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 }} />,
    );
    const rows = breakdownRows(container);

    expect(rows).toHaveLength(4);
    expect(rows.map((row) => rowText(row).value)).toEqual(["0 (0%)", "0 (0%)", "0 (0%)", "0 (0%)"]);
    expect(rows.map((row) => rowText(row).width)).toEqual(["0%", "0%", "0%", "0%"]);
  });

  it("uses the existing priority palette and says the label in text too", () => {
    const { container } = render(<ActivePriorityBreakdown counts={counts} />);
    const [first] = breakdownRows(container);

    // Colour is never the only signal: the category is spelled out beside the dot.
    expect(within(first).getByText("Low")).toBeInTheDocument();
    expect(first.querySelector("[data-breakdown-dot]")).toHaveAttribute("aria-hidden", "true");
    // The track restates the printed percentage, so it is not announced twice.
    expect(first.querySelector("[data-breakdown-track]")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("both breakdown panels share the modernized card surface", () => {
  it("uses the same shell as the KPI, analytics and activity surfaces", () => {
    for (const token of [
      "rounded-[16px]",
      "border-line",
      "bg-linear-to-br",
      "from-elevated",
      "to-subtle",
      "shadow-[var(--card-shadow)]",
      "px-[18px]",
      "max-[768px]:p-4",
    ]) {
      expect(panelSource).toContain(token);
    }
    // UI-D05-VP5-E1-R1: the owner reference draws a bare ~24px line glyph beside
    // the heading - no plate, no tint, no rounded well, no glow. It inherits
    // `text-ink` so it is white in dark and ink in light.
    expect(panelSource).toContain("flex size-6 shrink-0 items-center justify-center text-ink");
    expect(panelSource).toContain("aria-hidden");
    expect(panelSource).not.toContain("size-9");
    expect(panelSource).not.toContain("rounded-[10px]");
    expect(panelSource).not.toContain("bg-brand/12");
    expect(panelSource).not.toContain("shadow-[0_0_12px");
    expect(panelSource).not.toMatch(/rgba\(16,\s*185,\s*129/);
    expect(panelSource).not.toContain("bg-[rgba(16,185,129,0.12)]");
  });

  it("no longer builds a bordered card around every row", () => {
    for (const text of breakdownSources) {
      expect(text).not.toContain("priorityRow");
      expect(text).not.toContain(".module.css");
      expect(text).not.toMatch(/@apply/);
      expect(text).not.toMatch(/\bstyled\./);
    }
    // The separators live on the list; the row is a list item, not a surface.
    expect(panelSource).toContain("divide-y divide-line");
    expect(rowSource).toMatch(/<li\b/);
    expect(rowSource).not.toMatch(/border(-|\s)/);
    expect(panelSource).toMatch(/<ul\b/);
  });

  it("keeps inline style to the data-driven colour and width only", () => {
    // Geometry and colour come from the payload, so they cannot be static classes.
    expect(rowSource).toMatch(/style=\{\{\s*width:/);
    expect(rowSource).toMatch(/style=\{\{\s*backgroundColor: color/);
    // ... and nothing else may be inline.
    expect(panelSource).not.toMatch(/style=\{/);
    expect(reportsSource).not.toMatch(/style=\{/);
    expect(prioritySource).not.toMatch(/style=\{/);
  });

  it("keeps the legacy stylesheets on disk, unchanged and unused", () => {
    // Untouched file, still holding the rules it always had.
    for (const selector of [
      ".priorityCard",
      ".priorityCardHeader",
      ".priorityRow",
      ".priorityLabel",
      ".priorityProgressTrack",
      ".priorityProgressBar",
    ]) {
      expect(legacyBreakdownCss).toContain(selector);
    }
    // No source file imports it any more.
    expect(panelSource).not.toContain("BreakdownCards.module.css");
    expect(rowSource).not.toContain("BreakdownCards.module.css");
    expect(reportsSource).not.toContain("BreakdownCards.module.css");
    expect(prioritySource).not.toContain("BreakdownCards.module.css");

    // Same for the shared dashboard module: the row's old grid rule is still there.
    expect(legacyDashboardCss).toContain(".modernBottomGrid");
    expect(lowerRowSource).not.toContain("DashboardAnalytics.module.css");
  });
});

describe("role composition is preserved", () => {
  it("gives Super Admin the reports breakdown beside the feed", () => {
    const { container } = render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );
    const row = lowerRow(container) as HTMLElement;

    expect(row.children).toHaveLength(2);
    expect(row.textContent).toMatch(/Management Reports Breakdown/);
    expect(row.textContent).toMatch(/Recent Activity/);
  });

  it("falls back to the priority breakdown when the trend payload is absent", () => {
    const { container } = render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={null} days={7} />,
    );
    const row = lowerRow(container) as HTMLElement;

    expect(row.children).toHaveLength(2);
    expect(row.querySelector('[data-breakdown-panel="priority"]')).toBeInTheDocument();
    expect(row.textContent).toMatch(/Active Tasks by Priority/);
    expect(row.textContent).toMatch(/Recent Activity/);
  });

  it("gives Admin the priority breakdown beside its own activity feed", () => {
    const { container } = render(
      <AdminDashboard overview={makeAdminOverview()} trends={makeTrends()} days={7} />,
    );
    const row = lowerRow(container) as HTMLElement;

    expect(row.children).toHaveLength(2);
    expect(row.querySelector('[data-breakdown-panel="priority"]')).toBeInTheDocument();
    expect(row.textContent).toMatch(/Recent Activity/);
    expect(row.textContent).not.toMatch(/Management Reports Breakdown/);
  });

  it("gives a Member the priority breakdown beside notifications, never activity", () => {
    const { container } = render(
      <MemberDashboard overview={makeMemberOverview()} trends={makeTrends()} />,
    );
    const row = lowerRow(container) as HTMLElement;

    expect(row.children).toHaveLength(2);
    expect(row.querySelector('[data-breakdown-panel="priority"]')).toBeInTheDocument();
    expect(row.textContent).toMatch(/Recent Notifications/);
    expect(container.querySelector("[data-recent-activity]")).toBeNull();
  });
});

describe("neighbouring surfaces are untouched", () => {
  it("keeps the executive KPIs, the analytics row and the details disclosure", () => {
    const { container } = render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );

    expect(container.querySelectorAll("[data-exec-kpi-card]")).toHaveLength(4);

    const analyticsRow = container.querySelector("[data-dashboard-analytics]") as HTMLElement;
    expect(analyticsRow).toBeInTheDocument();
    expect(analyticsRow.textContent).toMatch(/Completion Trends/);
    expect(analyticsRow.querySelector("[data-status-distribution]")).toBeInTheDocument();
    // Operational Details still closes the overview, after the lower row.
    const details = container.querySelector("details");
    if (details) {
      expect(
        (lowerRow(container) as HTMLElement).compareDocumentPosition(details) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it("keeps the activity feed rows and View All exactly as VP5-D1 shipped them", () => {
    const { container } = render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );
    const feed = container.querySelector("[data-recent-activity]") as HTMLElement;

    // The fixture feed is empty, so the composed empty state is what renders.
    expect(feed.querySelector("[data-recent-activity-empty]")).toBeInTheDocument();
    expect(within(feed).getByRole("link", { name: /view all activity/i })).toHaveAttribute(
      "href",
      "/activity",
    );
  });

  it("requests nothing: the panels render the payload they were handed", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    render(
      <ManagementReportStatusBreakdown
        counts={{ DRAFT: 1, SUBMITTED: 0, UNDER_REVIEW: 0, REVISION_REQUIRED: 0, APPROVED: 0 }}
      />,
    );
    render(<ActivePriorityBreakdown counts={{ LOW: 1, MEDIUM: 0, HIGH: 0, URGENT: 0 }} />);

    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockRestore();
  });
});

describe("component ownership is where it is claimed to be", () => {
  it("exports the row from the role-dashboard folder and the panels from BreakdownCards", () => {
    expect(lowerRowSource).toContain("export const DashboardLowerRow");
    expect(panelSource).toContain("export const BreakdownPanel");
    expect(reportsSource).toContain("export const ManagementReportStatusBreakdown");
    expect(prioritySource).toContain("export const ActivePriorityBreakdown");
    expect(rowSource).toContain("export const BreakdownProgressRow");
    expect(FIXTURE_TOTAL).toBe(15);
  });
});
