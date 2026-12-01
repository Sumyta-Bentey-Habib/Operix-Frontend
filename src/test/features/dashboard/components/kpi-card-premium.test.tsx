import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdminDashboard } from "@/features/dashboard/components/RoleDashboards/AdminDashboard";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { DASHBOARD_METRIC_COLORS, DASHBOARD_METRIC_ITEM_COLORS } from "@/utils/dashboard-colors";
import {
  makeAdminOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
} from "@/test/support/fixtures/dashboard";

/**
 * Premium KPI cards (UI-D05-C3-B4).
 *
 * The batch is visual only. These tests pin the three things a styling pass can
 * quietly break: which card is emphasised, that semantic colours were not
 * repainted for branding, and that no comparison copy was invented. The data
 * contract itself (titles, values, rows, zeros, unavailable glyphs) is already
 * covered by `kpi-card-compact.test.tsx` and is deliberately not duplicated.
 */

const KPI_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components/KpiGrid",
);
const cardSource = readFileSync(path.join(KPI_DIR, "ModernKpiCard.tsx"), "utf8");
const rowSource = readFileSync(path.join(KPI_DIR, "ModernKpiMetricRow.tsx"), "utf8");
const gridSource = readFileSync(path.join(KPI_DIR, "ModernKpiGrid.tsx"), "utf8");

const articles = () => screen.getAllByRole("article");
const emphasised = () => document.querySelectorAll("[data-kpi-emphasis='true']");

const VIEWS = [
  {
    role: "SUPER_ADMIN",
    view: <SuperAdminDashboard overview={makeSuperAdminOverview()} />,
  },
  { role: "ADMIN", view: <AdminDashboard overview={makeAdminOverview()} /> },
  { role: "MEMBER", view: <MemberDashboard overview={makeMemberOverview()} /> },
] as const;

describe("First-card emphasis is positional, not semantic", () => {
  it.each(VIEWS)("emphasises exactly the first $role card", ({ view }) => {
    const { unmount } = render(view);

    expect(articles()).toHaveLength(4);
    expect(emphasised()).toHaveLength(1);
    expect(emphasised()[0]).toBe(articles()[0]);
    expect(articles()[0]).toHaveAttribute("data-kpi-emphasis", "true");
    for (const card of articles().slice(1)) {
      expect(card).not.toHaveAttribute("data-kpi-emphasis");
    }

    unmount();
  });

  it("gives the emphasised card the brand border and wash, and no other card", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const [first, ...rest] = articles();
    expect(first.className).toContain("border-brand/35");
    expect(first.className).toContain("from-brand-soft/60");
    for (const card of rest) {
      expect(card.className).toContain("border-line");
      expect(card.className).not.toContain("border-brand");
      expect(card.className).not.toContain("from-brand-soft");
    }
  });

  it("derives the emphasis from the card index in the grid, never from its status", () => {
    // Position is the only fact a card cannot know about itself; keying the wash
    // on a badge type would silently move it if a role's card order changed.
    expect(gridSource).toContain("emphasis={index === 0}");
    expect(cardSource).toMatch(/emphasis = false/);
  });

  it("keeps the emphasis decorative: no extra heading, control or live region", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const first = articles()[0];
    expect(first.querySelectorAll("a,button,input,select,textarea")).toHaveLength(0);
    expect(first).not.toHaveAttribute("tabindex");
    // The only added node is the aria-hidden top edge.
    const edge = first.querySelector("[data-kpi-edge]");
    expect(edge).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Premium surface, icon plate and value hierarchy", () => {
  it("draws one decorative top edge per card and a layered surface", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    expect(document.querySelectorAll("[data-kpi-edge]")).toHaveLength(4);
    for (const edge of document.querySelectorAll("[data-kpi-edge]")) {
      expect(edge).toHaveAttribute("aria-hidden", "true");
    }

    for (const card of articles()) {
      expect(card.className).toContain("bg-linear-to-br");
      expect(card.className).toContain("from-elevated");
      expect(card.className).toContain("to-subtle");
    }
  });

  it("uses a raised brand icon plate on every card, still hidden from assistive tech", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    for (const card of articles()) {
      const plate = card.querySelector<HTMLElement>("[data-kpi-title]")?.previousElementSibling;
      expect(plate, "icon plate missing").not.toBeNull();
      expect(plate).toHaveAttribute("aria-hidden", "true");
      // VP3-B grew the bed 40 -> 48px so it can anchor the hero the way the
      // reference's larger well does, and made it span both hero rows.
      expect(plate!.className).toContain("size-12");
      expect(plate!.className).toContain("row-span-2");
      expect(plate!.className).toContain("from-brand-soft");
      expect(plate!.className).toContain("ring-brand/25");
      expect(plate!.className).toContain("ring-inset");
      expect(plate!.className).toContain("dark:text-brand");
      // Decorative by construction.
      expect(plate!.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("promotes the value above the supporting rows without changing its text", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const value = articles()[0].querySelector("[data-kpi-value]") as HTMLElement;
    expect(value.textContent).toBe("88");
    // VP3-B replaced the single 2rem value with a measured container-keyed ladder
    // (1.75 / 2 / 2.3rem) so a text headline such as "120 Members" cannot wrap on
    // a 272px card. The base step is asserted here; the ladder is pinned in
    // kpi-hero-composition.test.tsx.
    expect(value.className).toContain("text-[1.75rem]");
    expect(value.className).toContain("tabular-nums");
    expect(value.className).toContain("tracking-[-0.035em]");
  });

  it("keeps an unavailable value muted, so a dash never looks like a measured zero", () => {
    render(<MemberDashboard overview={makeMemberOverview({ completionRate: null })} />);

    const value = articles()[2].querySelector("[data-kpi-value]") as HTMLElement;
    expect(value.textContent).toContain("—");
    expect(value.className).toContain("text-ink-secondary");
    expect(value).toHaveAttribute("title");
  });

  it("replaces the category accent line but keeps category badges identifiable", () => {
    // The per-category gradient line is gone from the card surface...
    expect(cardSource).not.toContain("CARD_ACCENT");
    expect(cardSource).not.toContain("from-[#3b82f6]");
    expect(cardSource).not.toContain("from-[#f59e0b]");
    // ...while every badge category keeps its own tint, because its text is data.
    for (const rgba of [
      "rgba(59,130,246,0.25)",
      "rgba(245,158,11,0.25)",
      "rgba(16,185,129,0.25)",
      "rgba(168,85,247,0.25)",
    ]) {
      expect(cardSource).toContain(rgba);
    }
  });

  it("renders the first card's badge with its category tint intact", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const badge = articles()[0].querySelector("[data-kpi-badge]") as HTMLElement;
    expect(badge.textContent).toContain("Total: 100");
    expect(badge.className).toContain("border-[rgba(59,130,246,0.25)]");
    expect(badge.className).toContain("bg-[rgba(59,130,246,0.14)]");
  });
});

describe("Semantic indicator colours survive the rebrand pass", () => {
  // jsdom normalises the inline hex to `rgb(r, g, b)`, so compare in that form.
  const asRgb = (hex: string): string => {
    const value = hex.replace("#", "");
    return `rgb(${parseInt(value.slice(0, 2), 16)}, ${parseInt(value.slice(2, 4), 16)}, ${parseInt(
      value.slice(4, 6),
      16,
    )})`;
  };

  it("keeps every supporting dot's data-driven colour exactly", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const dotColor = (cardIndex: number, rowIndex: number): string => {
      const row = articles()[cardIndex].querySelectorAll("[data-kpi-row]")[rowIndex];
      return row.querySelector("span[aria-hidden='true']")!.getAttribute("style") ?? "";
    };

    // Card 1 rows: total, completed, overdue, cancelled.
    expect(dotColor(0, 0)).toContain(asRgb(DASHBOARD_METRIC_ITEM_COLORS.totalTasks));
    expect(dotColor(0, 1)).toContain(asRgb(DASHBOARD_METRIC_ITEM_COLORS.completedTasks));
    expect(dotColor(0, 2)).toContain(asRgb(DASHBOARD_METRIC_ITEM_COLORS.overdueTasks));
    expect(dotColor(0, 3)).toContain(asRgb(DASHBOARD_METRIC_ITEM_COLORS.cancelledTasks));
    // Card 3 rows: revision required (red), review queue (purple).
    expect(dotColor(2, 2)).toContain(asRgb(DASHBOARD_METRIC_ITEM_COLORS.revisionRequired));
    expect(dotColor(3, 1)).toContain(asRgb(DASHBOARD_METRIC_ITEM_COLORS.reviewQueue));
  });

  it("never hardcodes a dot colour in the row component", () => {
    // The row may only use the data value; a literal palette hex in the component
    // would mean a semantic colour had been rebound to the brand.
    expect(rowSource).toMatch(/style=\{\{\s*backgroundColor:\s*color\s*\}\}/);
    for (const hex of Object.values(DASHBOARD_METRIC_COLORS)) {
      expect(rowSource.toUpperCase()).not.toContain(hex.toUpperCase());
    }
  });

  it("keeps the dots decorative rather than announced", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    for (const row of document.querySelectorAll("[data-kpi-row]")) {
      expect(row.querySelector("span[aria-hidden='true']")).not.toBeNull();
    }
  });
});

describe("No fabricated comparison data was introduced", () => {
  it("adds no delta, growth arrow or period comparison to any role", () => {
    for (const { view } of VIEWS) {
      const { container, unmount } = render(view);

      const text = container.textContent ?? "";
      expect(text).not.toMatch(/vs last/i);
      expect(text).not.toMatch(/[↑↓▲▼]/);
      expect(text).not.toMatch(/[+-]\d+(\.\d+)?%/);
      // A measured rate is data and stays; a change value does not exist.
      expect(text).not.toMatch(/change|increase|decrease|growth/i);

      unmount();
    }
  });

  it("keeps the real completion rate readable as data, not as a delta", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const value = articles()[2].querySelector("[data-kpi-value]") as HTMLElement;
    expect(value.textContent).toBe("47.25%");
  });
});

describe("B4 leaves the surrounding contract untouched", () => {
  it("keeps the MEMBER headline-only card free of rows and dividers", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    const unread = articles()[3];
    expect(unread.querySelector("[data-kpi-metrics]")).toBeNull();
    expect(within(unread).queryByRole("list")).toBeNull();
    expect(unread.innerHTML).not.toMatch(/border-t/);
  });

  it("keeps one title and one value per card on every role", () => {
    for (const { view } of VIEWS) {
      const { unmount } = render(view);
      for (const card of articles()) {
        expect(card.querySelectorAll("[data-kpi-title]")).toHaveLength(1);
        expect(card.querySelectorAll("[data-kpi-value]")).toHaveLength(1);
      }
      unmount();
    }
  });

  it("keeps the container-query ladder from VP2 intact", () => {
    expect(gridSource).toContain("@container/kpi");
    expect(gridSource).toContain("@min-[649px]/kpi:grid-cols-2");
    expect(gridSource).toContain("@min-[1077px]/kpi:grid-cols-4");
    expect(gridSource).not.toMatch(/min-\[1381px\]/);
  });

  it("adds no stylesheet, @apply or static style object to the card", () => {
    expect(cardSource).not.toMatch(/@apply/);
    expect(cardSource).not.toMatch(/style=\{\{/);
    expect(cardSource).not.toMatch(/import\s+["'][^"']+\.css["']/);
    expect(rowSource).not.toMatch(/@apply/);
  });
});
