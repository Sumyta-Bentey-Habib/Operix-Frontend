import { readFileSync } from "node:fs";
import path from "node:path";
import { fireEvent, render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ActivePriorityBreakdown,
  TaskStatusBreakdown,
} from "@/features/dashboard/components/BreakdownCards/BreakdownCards";
import { CompletionTrendChart } from "@/features/dashboard/components/CompletionTrendChart/CompletionTrendChart";
import { CompletionTrendDaysSelector } from "@/features/dashboard/components/CompletionTrendChart/CompletionTrendDaysSelector";
import { StatusPieChart } from "@/features/dashboard/components/KpiGrid/StatusPieChart";
import {
  DashboardRecentActivity,
  DashboardRecentNotifications,
} from "@/features/dashboard/components/RecentFeed/RecentFeed";
import { TopContributorsPanel } from "@/features/dashboard/components/TopContributors/TopContributorsPanel";
import type { DashboardTopContributorsState } from "@/features/dashboard/hooks/use-dashboard-top-contributors";
import type { StatusPieChartProps } from "@/features/dashboard/components/KpiGrid/KpiGrid.types";
import { makeTopContributors, makeTrends } from "@/test/support/fixtures/dashboard";

/**
 * Dashboard header reference fidelity (UI-D05-VP5-E1 / R1).
 *
 * The owner's approved reference (`D:\Project\Operix-Backend\design\
 * main_dashboard_page.png`) draws every panel header as a **bare ~24px line glyph**
 * beside its heading - no icon well, no tinted plate, no rounded container, no
 * glow - with the panel's action right-aligned. Measured on the reference, the
 * glyph ink is 21-26px at ~2px stroke and is pure white, so it takes the heading's
 * own `text-ink` token (white in dark, ink in light), never a brand colour.
 *
 * An earlier pass wrongly standardised the seven headers on 36px brand-coloured
 * plates. Tests that pinned that plate are corrected here: they must enforce the
 * owner's design, not prevent it. What must NOT change is also pinned: the
 * semantic status palette (completed = green), the range-control behaviour, and
 * the Tailwind-only boundary.
 */

const COMPONENT_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components",
);
const source = (relative: string) => readFileSync(path.join(COMPONENT_DIR, relative), "utf8");

/** The reference's bare header glyph: 24px, no plate, inheriting the ink token. */
const SHARED_GLYPH = "flex size-6 shrink-0 items-center justify-center text-ink";

const SHARED_TITLE = "m-0 text-[1.08rem] leading-snug font-bold tracking-[-0.01em] text-ink";

/**
 * The decorative header glyph span for a rendered panel. The heading sits in a
 * text column beside the glyph, so the glyph is the `aria-hidden` span in the row
 * directly above that column - which also keeps the semantic row icons in the
 * Recent Activity/Notifications bodies out of the selection.
 */
const headerGlyph = (root: HTMLElement) => {
  const h3 = root.querySelector("h3");
  const row = h3?.parentElement?.parentElement ?? null;
  return row?.querySelector<HTMLElement>('span[aria-hidden="true"]') ?? null;
};

const contributorState = (): DashboardTopContributorsState => ({
  contributors: makeTopContributors(),
  loading: false,
  error: null,
  refresh: vi.fn(),
});

const pieItems: StatusPieChartProps["items"] = [
  { key: "COMPLETED", label: "Completed", count: 10, color: "#10B981" },
  { key: "IN_PROGRESS", label: "In Progress", count: 4, color: "#3B82F6" },
];

const activity = {
  id: "a1",
  actorId: "m1",
  action: "TASK_SUBMITTED",
  entityType: "TASK",
  entityId: "t1",
  metadata: null,
  createdAt: "2026-09-06T22:00:00.000Z",
  actor: { id: "m1", name: "Nusrat Hasan" },
};

const notification = {
  id: "n1",
  actorId: "m1",
  type: "TASK_ASSIGNED",
  title: "A task was assigned to you",
  body: "Prepare the batch record review.",
  targetType: "TASK",
  targetId: "t1",
  readAt: null,
  resolvedAt: null,
  resolution: null,
  actionState: "ACTIONABLE" as const,
  createdAt: "2026-09-06T22:00:00.000Z",
  isRead: false,
  actor: { id: "m1", name: "Avijit Dey" },
};

/** Every panel header that can appear on a Dashboard, with its rendered root. */
const headers = () => {
  const contributors = render(
    <TopContributorsPanel state={contributorState()} role="SUPER_ADMIN" />,
  ).container;
  const trend = render(<CompletionTrendChart points={makeTrends().completionTrend} />).container;
  const status = render(
    <StatusPieChart items={pieItems} subtitle="Volume proportion by status" />,
  ).container;
  const breakdown = render(
    <ActivePriorityBreakdown counts={{ LOW: 1, MEDIUM: 2, HIGH: 3, URGENT: 4 }} />,
  ).container;
  const activityFeed = render(
    <DashboardRecentActivity activities={[activity]} asOf="2026-09-07T00:00:00.000Z" />,
  ).container;
  const notifications = render(
    <DashboardRecentNotifications notifications={[notification]} asOf="2026-09-07T00:00:00.000Z" />,
  ).container;

  return { contributors, trend, status, breakdown, activityFeed, notifications };
};

describe("every Dashboard panel header uses the reference's bare glyph", () => {
  it("renders one bare 24px glyph per header, with no plate, tint or glow", () => {
    const roots = headers();

    for (const [name, root] of Object.entries(roots)) {
      const glyph = headerGlyph(root);
      expect(glyph, `${name} has no header glyph`).not.toBeNull();
      expect(glyph!.className, `${name} glyph treatment drifted`).toBe(SHARED_GLYPH);
      // Decorative: the heading beside it already names the panel.
      expect(glyph!.getAttribute("aria-hidden")).toBe("true");

      const svg = glyph!.querySelector("svg");
      expect(svg, `${name} glyph has no svg`).not.toBeNull();
      expect(svg!.getAttribute("width"), `${name} glyph width`).toBe("24");
      expect(svg!.getAttribute("height"), `${name} glyph height`).toBe("24");

      // The unrequested tinted plate is gone entirely: no 36px well, no rounded
      // container, no background tint and no decorative glow.
      expect(glyph!.className, `${name} still has an icon well`).not.toContain("size-9");
      expect(glyph!.className, `${name} still has a rounded plate`).not.toContain("rounded");
      expect(glyph!.className, `${name} still paints a plate background`).not.toMatch(/\bbg-/);
      expect(glyph!.className, `${name} still casts a plate glow`).not.toContain("shadow-");
    }
  });

  it("renders the identical heading typography on all seven panels", () => {
    const roots = headers();

    for (const [name, root] of Object.entries(roots)) {
      const headings = root.querySelectorAll("h3");
      expect(headings.length, `${name} heading count`).toBe(1);
      expect(headings[0].className, `${name} heading drifted`).toBe(SHARED_TITLE);
    }
  });

  it("collects and, where present, restates the subtitle at one size", () => {
    const roots = headers();

    for (const [name, root] of Object.entries(roots)) {
      const subtitle = root.querySelector("h3")?.parentElement?.querySelector("p");
      if (!subtitle) continue;
      if (name === "contributors") {
        expect(subtitle).toHaveClass("sr-only");
        expect(subtitle).not.toBeEmptyDOMElement();
        continue;
      }
      const className = subtitle.className;
      expect(className, `${name} subtitle size drifted`).toContain("text-[0.8rem]");
      expect(className, `${name} subtitle leading drifted`).toContain("leading-[1.4]");
      expect(className, `${name} subtitle colour drifted`).toContain("text-ink-secondary");
    }
  });

  it("no longer paints a header glyph in the non-semantic emerald", () => {
    for (const file of [
      "BreakdownCards/BreakdownPanel.tsx",
      "KpiGrid/StatusPieChart.tsx",
      "CompletionTrendChart/CompletionTrendChart.tsx",
    ]) {
      const text = source(file);
      expect(text, `${file} still uses the emerald tint`).not.toMatch(/rgba\(16,\s*185,\s*129/);
    }
  });
});

describe("the semantic status palette is not a decoration", () => {
  it("keeps completed and approved green in the single colour source", () => {
    const colors = readFileSync(
      path.resolve(import.meta.dirname, "../../../../constants/colors.ts"),
      "utf8",
    );

    // Completion green is a status, not a brand accent: it stays.
    expect(colors).toMatch(/COMPLETED:\s*"#10B981"/);
    expect(colors).toMatch(/APPROVED:\s*"#10B981"/);
    // LOW priority is green for the same reason.
    expect(colors).toMatch(/LOW:\s*"#10B981"/);
  });

  it("still renders the completed slice in its status colour", () => {
    // The real path: TaskStatusBreakdown maps counts through
    // DASHBOARD_STATUS_COLORS, so a completed task must still paint green even
    // though the header plate no longer does.
    const { container } = render(
      <TaskStatusBreakdown
        counts={{ PENDING: 0, IN_PROGRESS: 4, COMPLETED: 10, CANCELLED: 1 } as never}
      />,
    );
    const strokes = [...container.querySelectorAll("path[stroke]")].map((p) =>
      p.getAttribute("stroke"),
    );

    expect(strokes).toContain("#10B981");
  });
});

describe("the 7 / 30 / 90 control stays right-aligned when it wraps", () => {
  it("carries ml-auto so a wrapped pill sits at the trailing edge", () => {
    const { container } = render(<CompletionTrendDaysSelector days={7} onChange={() => {}} />);
    const group = container.querySelector('[role="group"]') as HTMLElement;

    // Without this, `justify-between` places a lone wrapped item at flex-start,
    // so the pill dropped to a new line flush left - unlike every other panel
    // action, which is right-aligned.
    expect(group.className).toContain("ml-auto");
    expect(group.className).toContain("shrink-0");
    expect(group.className).toContain("flex-wrap");
  });

  it("keeps the header wrapping behaviour of the chart itself", () => {
    const trend = source("CompletionTrendChart/CompletionTrendChart.tsx");

    // The header must still be able to wrap rather than squeeze the title on a
    // phone; the fix is alignment, not removing the wrap.
    expect(trend).toContain("flex flex-wrap items-center justify-between gap-3");
  });

  it("preserves the range control's behaviour and accessibility", () => {
    const onChange = vi.fn();
    const { container } = render(<CompletionTrendDaysSelector days={7} onChange={onChange} />);
    const group = within(container).getByRole("group");

    expect(group).toHaveAttribute("aria-label");
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((b) => b.textContent?.trim())).toEqual(["7 Days", "30 Days", "90 Days"]);
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["true", "false", "false"]);

    fireEvent.click(buttons[1]);
    expect(onChange).toHaveBeenCalledWith(30);
    fireEvent.click(buttons[2]);
    expect(onChange).toHaveBeenCalledWith(90);
  });

  it("renders the control inside the chart header without a viewport breakpoint", () => {
    const { container } = render(
      <CompletionTrendChart
        points={makeTrends().completionTrend}
        days={7}
        onDaysChange={() => {}}
      />,
    );

    expect(container.querySelector('[role="group"]')).not.toBeNull();
    // The chart's own layout is container-driven, not viewport-driven.
    expect(source("CompletionTrendChart/CompletionTrendChart.tsx")).not.toMatch(
      /[^-\w](sm|md|lg|xl|2xl):/,
    );
  });
});

describe("VP5-E1 stays inside the Tailwind-only boundary", () => {
  it("adds no stylesheet import, @apply, CSS-in-JS or inline presentation style", () => {
    for (const file of [
      "BreakdownCards/BreakdownPanel.tsx",
      "KpiGrid/StatusPieChart.tsx",
      "CompletionTrendChart/CompletionTrendChart.tsx",
      "CompletionTrendChart/CompletionTrendDaysSelector.tsx",
    ]) {
      const text = source(file);
      expect(text, `${file} imports a stylesheet`).not.toMatch(
        /from\s+["'][^"']*\.module\.css["']/,
      );
      expect(text, `${file} uses @apply`).not.toMatch(/@apply/);
      expect(text, `${file} uses CSS-in-JS`).not.toMatch(/\bstyled\./);
      expect(text, `${file} uses an inline presentation style`).not.toMatch(/style=\{\{/);
    }
  });

  it("uses the heading's own ink token and never a tinted header plate", () => {
    // The reference glyph is neutral, so it inherits `text-ink` - no brand tint,
    // no plate background, no glow. Reusing that token also changes no palette.
    for (const file of [
      "BreakdownCards/BreakdownPanel.tsx",
      "KpiGrid/StatusPieChart.tsx",
      "CompletionTrendChart/CompletionTrendChart.tsx",
      "TopContributors/TopContributorsPanel.tsx",
      "RecentFeed/RecentFeed.tsx",
    ]) {
      const text = source(file);
      expect(text, `${file} lost the bare header glyph`).toContain(SHARED_GLYPH);
      expect(text, `${file} still tints a header plate`).not.toContain("bg-brand/12");
      expect(text, `${file} still rounds a header plate`).not.toContain("rounded-[10px]");
      // A new hardcoded brand hex would be a palette change.
      expect(text).not.toMatch(/text-\[#(?:dc2626|ef4444)\]/);
    }
  });
});
