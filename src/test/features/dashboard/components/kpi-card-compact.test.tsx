import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdminDashboard } from "@/features/dashboard/components/RoleDashboards/AdminDashboard";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import {
  makeAdminOverview,
  makeEmptyMemberOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
  makeTrends,
} from "@/test/support/fixtures/dashboard";

/**
 * Compact KPI band (UI-D05-C2).
 *
 * The batch changed presentation only: the same four cards, the same titles,
 * the same backend values and the same role authorization. These tests therefore
 * assert two things a class rename cannot prove on its own - the rendered data
 * contract is unchanged, and the migrated components are styled by Tailwind
 * utilities instead of the legacy CSS Module.
 */

const KPI_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components/KpiGrid",
);

const kpiSource = (name: string): string => readFileSync(path.join(KPI_DIR, name), "utf8");

const cards = () => screen.getAllByRole("article");

const SUPER_ADMIN_TITLES = [
  DASHBOARD_STRINGS.cards.activeWorkload,
  DASHBOARD_STRINGS.cards.operationalScope,
  DASHBOARD_STRINGS.cards.completionRate,
  DASHBOARD_STRINGS.cards.managementReports,
];

const ADMIN_TITLES = [
  DASHBOARD_STRINGS.cards.activeWorkload,
  DASHBOARD_STRINGS.cards.managedScope,
  DASHBOARD_STRINGS.cards.completionRate,
  DASHBOARD_STRINGS.cards.mySubmittedReports,
];

const MEMBER_TITLES = [
  DASHBOARD_STRINGS.cards.myActiveTasks,
  DASHBOARD_STRINGS.cards.taskQuality,
  DASHBOARD_STRINGS.cards.myPerformance,
  DASHBOARD_STRINGS.cards.unreadAlerts,
];

describe("KPI band composition is unchanged by the styling migration", () => {
  it("keeps exactly four cards per role with their existing titles and order", () => {
    const views = [
      {
        title: SUPER_ADMIN_TITLES,
        view: <SuperAdminDashboard overview={makeSuperAdminOverview()} />,
      },
      { title: ADMIN_TITLES, view: <AdminDashboard overview={makeAdminOverview()} /> },
      { title: MEMBER_TITLES, view: <MemberDashboard overview={makeMemberOverview()} /> },
    ];

    for (const { title, view } of views) {
      const { unmount } = render(view);
      expect(cards()).toHaveLength(4);
      title.forEach((expected, index) => {
        expect(within(cards()[index]).getByText(expected)).toBeInTheDocument();
      });
      unmount();
    }
  });

  it("keeps every headline value exactly as the backend reported it", () => {
    const superAdmin = render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);
    expect(within(cards()[0]).getByText("88")).toBeInTheDocument();
    expect(within(cards()[1]).getByText("33 People")).toBeInTheDocument();
    expect(within(cards()[2]).getByText("47.25%")).toBeInTheDocument();
    expect(within(cards()[3]).getByText("6")).toBeInTheDocument();
    superAdmin.unmount();

    const admin = render(<AdminDashboard overview={makeAdminOverview()} />);
    expect(within(cards()[0]).getByText("22")).toBeInTheDocument();
    expect(within(cards()[1]).getByText("8 Members")).toBeInTheDocument();
    expect(within(cards()[2]).getByText("72.5%")).toBeInTheDocument();
    expect(within(cards()[3]).getByText("3")).toBeInTheDocument();
    admin.unmount();

    render(<MemberDashboard overview={makeMemberOverview()} />);
    expect(within(cards()[0]).getByText("4")).toBeInTheDocument();
    expect(within(cards()[1]).getByText("1 Revision")).toBeInTheDocument();
    expect(within(cards()[2]).getByText("66.67%")).toBeInTheDocument();
    expect(within(cards()[3]).getByText("3")).toBeInTheDocument();
  });

  it("keeps the supporting rows the compact layout was meant to tighten", () => {
    const superAdmin = render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);
    // 4 + 2 + 4 + 2 supporting rows across the four cards.
    expect(within(cards()[0]).getAllByRole("listitem")).toHaveLength(4);
    expect(within(cards()[1]).getAllByRole("listitem")).toHaveLength(2);
    expect(within(cards()[2]).getAllByRole("listitem")).toHaveLength(4);
    expect(within(cards()[3]).getAllByRole("listitem")).toHaveLength(2);
    superAdmin.unmount();

    const admin = render(<AdminDashboard overview={makeAdminOverview()} />);
    expect(within(cards()[0]).getAllByRole("listitem")).toHaveLength(3);
    expect(within(cards()[1]).getAllByRole("listitem")).toHaveLength(2);
    expect(within(cards()[2]).getAllByRole("listitem")).toHaveLength(2);
    expect(within(cards()[3]).getAllByRole("listitem")).toHaveLength(2);
    admin.unmount();

    render(<MemberDashboard overview={makeMemberOverview()} />);
    expect(within(cards()[0]).getAllByRole("listitem")).toHaveLength(1);
    expect(within(cards()[1]).getAllByRole("listitem")).toHaveLength(1);
    expect(within(cards()[2]).getAllByRole("listitem")).toHaveLength(3);
  });

  it("does not repeat a MEMBER supporting metric to fill a card", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    for (const label of [
      DASHBOARD_STRINGS.metrics.dueSoon,
      DASHBOARD_STRINGS.metrics.overdueTasks,
      DASHBOARD_STRINGS.metrics.completedTasks,
      DASHBOARD_STRINGS.metrics.onTimeRate,
      DASHBOARD_STRINGS.metrics.averageCompletion,
    ]) {
      expect(screen.getAllByText(label), `${label} should appear once`).toHaveLength(1);
    }
    for (const label of [
      DASHBOARD_STRINGS.metrics.totalTasks,
      DASHBOARD_STRINGS.metrics.activeTasks,
      DASHBOARD_STRINGS.metrics.revisionRequired,
    ]) {
      expect(screen.queryAllByText(label), `${label} should be gone`).toHaveLength(0);
    }
  });

  it("renders no empty metrics list or divider on the headline-only card", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    const unread = cards()[3];
    expect(within(unread).getByText(DASHBOARD_STRINGS.cards.unreadAlerts)).toBeInTheDocument();
    expect(within(unread).getByText(DASHBOARD_STRINGS.badges.inbox)).toBeInTheDocument();

    // The old markup always emitted the list container, which drew a border above nothing.
    expect(unread.querySelector("[data-kpi-metrics]")).toBeNull();
    expect(within(unread).queryByRole("list")).toBeNull();
    expect(within(unread).queryAllByRole("listitem")).toHaveLength(0);
    expect(unread.innerHTML).not.toMatch(/border-t/);
  });
});

describe("KPI truthfulness survives the migration", () => {
  it("keeps genuine zeroes as zeroes", () => {
    render(<MemberDashboard overview={makeEmptyMemberOverview()} />);

    expect(within(cards()[0]).getByText("Total: 0")).toBeInTheDocument();
    expect(within(cards()[1]).getByText("0 Revisions")).toBeInTheDocument();
    expect(within(cards()[2]).getAllByText("0%")).toHaveLength(2);
    expect(within(cards()[2]).getByText("0 min")).toBeInTheDocument();
    expect(within(cards()[3]).getByText("0")).toBeInTheDocument();
    expect(screen.queryByText("—")).not.toBeInTheDocument();
  });

  it("keeps a not-computable value unavailable, never 0", () => {
    render(
      <MemberDashboard
        overview={makeMemberOverview({
          completionRate: null,
          onTimeRate: null,
          averageCompletionMinutes: null,
        })}
      />,
    );

    const card = cards()[2];
    expect(within(card).getAllByText("—")).toHaveLength(3);
    expect(within(card).queryByText("0%")).not.toBeInTheDocument();
    expect(
      within(card).getAllByTitle(DASHBOARD_STRINGS.unavailable.explanation).length,
    ).toBeGreaterThanOrEqual(3);
  });

  it("keeps an unavailable headline explained in the value and the badge", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const scope = cards()[1];
    // "— People" is not what the payload says, and the Teams badge is unavailable.
    expect(within(scope).getByText("— Teams")).toBeInTheDocument();
    expect(
      within(scope)
        .getAllByTitle(DASHBOARD_STRINGS.unavailable.explanation)
        .some((node) => node.textContent?.includes("— Teams")),
    ).toBe(true);
    expect(
      within(scope).getAllByText(new RegExp(DASHBOARD_STRINGS.unavailable.explanation)).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("keeps the badge text and category of every role", () => {
    const superAdmin = render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);
    expect(within(cards()[0]).getByText("Total: 100")).toBeInTheDocument();
    expect(within(cards()[2]).getByText(DASHBOARD_STRINGS.badges.quality)).toBeInTheDocument();
    expect(within(cards()[3]).getByText("Pending: 6")).toBeInTheDocument();
    superAdmin.unmount();

    const admin = render(<AdminDashboard overview={makeAdminOverview()} />);
    expect(within(cards()[1]).getByText("2 Teams")).toBeInTheDocument();
    expect(within(cards()[2]).getByText(DASHBOARD_STRINGS.badges.efficiency)).toBeInTheDocument();
    expect(within(cards()[3]).getByText(DASHBOARD_STRINGS.badges.reports)).toBeInTheDocument();
    admin.unmount();

    render(<MemberDashboard overview={makeMemberOverview()} />);
    expect(within(cards()[0]).getByText("Total: 12")).toBeInTheDocument();
    expect(within(cards()[2]).getByText(DASHBOARD_STRINGS.badges.score)).toBeInTheDocument();
  });

  it("never exposes another role's metrics on a card", () => {
    render(<MemberDashboard overview={makeMemberOverview()} />);

    for (const forbidden of [
      DASHBOARD_STRINGS.metrics.totalAdmins,
      DASHBOARD_STRINGS.metrics.totalMembers,
      DASHBOARD_STRINGS.metrics.scopedTeams,
      DASHBOARD_STRINGS.cards.managementReports,
      DASHBOARD_STRINGS.cards.operationalScope,
      DASHBOARD_STRINGS.cards.managedScope,
      DASHBOARD_STRINGS.cards.mySubmittedReports,
    ]) {
      expect(screen.queryByText(forbidden)).not.toBeInTheDocument();
    }
  });
});

describe("KPI accessibility", () => {
  it("keeps every card a static, non-focusable article with real list semantics", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    for (const card of cards()) {
      expect(card.tagName).toBe("ARTICLE");
      expect(card).not.toHaveAttribute("tabindex");
      expect(card.querySelectorAll("a,button,input,select,textarea")).toHaveLength(0);
    }
    // Supporting rows stay a list, so their grouping is announced.
    expect(within(cards()[0]).getByRole("list")).toBeInTheDocument();
    expect(within(cards()[0]).getAllByRole("listitem")).toHaveLength(4);
  });

  it("keeps the decorative icon and accent out of the accessibility tree", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const card = cards()[0];
    const decorations = [
      ...card.querySelectorAll("span[aria-hidden='true'], svg[aria-hidden='true']"),
    ];
    expect(decorations.length).toBeGreaterThanOrEqual(2);
  });
});

describe("KPI styling contract (Tailwind v4, no CSS Module)", () => {
  it("no longer reads the legacy CSS Module", () => {
    for (const name of ["ModernKpiGrid.tsx", "ModernKpiCard.tsx", "ModernKpiMetricRow.tsx"]) {
      const source = kpiSource(name);
      expect(source, `${name} still imports the CSS Module`).not.toMatch(
        /from\s+["']\.\/KpiGrid\.module\.css["']/,
      );
      expect(source, `${name} still uses a CSS Module binding`).not.toMatch(/\bstyles\./);
      expect(source, `${name} still composes a module class`).not.toMatch(/styles\[/);
    }
  });

  it("expresses the responsive column ladder as container queries", () => {
    const grid = kpiSource("ModernKpiGrid.tsx");

    expect(grid).toMatch(/grid-cols-1/);
    // UI-D05-VP2: the ladder measures the band's own container, because the
    // sidebar changes the available width without changing the viewport.
    expect(grid).toMatch(/@container\/kpi/);
    expect(grid).toMatch(/@min-\[649px\]\/kpi:grid-cols-2/);
    expect(grid).toMatch(/@min-\[1077px\]\/kpi:grid-cols-4/);
    expect(grid).toMatch(/gap-3\.5/);
    // The viewport ladder is gone: it could not see the released sidebar width.
    expect(grid).not.toMatch(/min-\[681px\]:grid-cols-2/);
    expect(grid).not.toMatch(/min-\[1381px\]:grid-cols-4/);
  });

  it("uses semantic tokens, compact spacing and reduced-motion variants", () => {
    const card = kpiSource("ModernKpiCard.tsx");
    const row = kpiSource("ModernKpiMetricRow.tsx");

    expect(card).toMatch(/border-line\b/);
    expect(card).toMatch(/text-ink\b/);
    expect(card).toMatch(/bg-linear-to-br/);
    expect(card).toMatch(/motion-reduce:transition-none/);
    expect(card).toMatch(/max-\[768px\]:/);
    expect(card).toMatch(/tabular-nums/);

    expect(row).toMatch(/text-ink-secondary/);
    expect(row).toMatch(/tabular-nums/);
    expect(row).toMatch(/truncate/);
    // The dot colour stays data-driven.
    expect(row).toMatch(/backgroundColor/);
  });

  it("no component in KpiGrid/ imports the legacy CSS Module any more", () => {
    const sources = readdirSync(KPI_DIR).filter(
      (name) => name.endsWith(".tsx") || name.endsWith(".ts"),
    );

    for (const name of sources) {
      const source = kpiSource(name);
      expect(source, `${name} imports KpiGrid.module.css`).not.toMatch(
        /from\s+["'][^"']*KpiGrid\.module\.css["']/,
      );
      expect(source, `${name} imports any stylesheet`).not.toMatch(/import\s+["'][^"']+\.css["']/);
    }
  });

  it("adds no stylesheet, no static style object and no @apply", () => {
    for (const name of ["ModernKpiGrid.tsx", "ModernKpiCard.tsx"]) {
      const source = kpiSource(name);
      expect(source, `${name} uses @apply`).not.toMatch(/@apply/);
      expect(source, `${name} injects a style object`).not.toMatch(/style=\{\{/);
      expect(source, `${name} imports a stylesheet`).not.toMatch(/import\s+["'][^"']+\.css["']/);
    }

    // The one permitted inline style is the data-driven metric dot colour.
    const row = kpiSource("ModernKpiMetricRow.tsx");
    expect(row).not.toMatch(/@apply/);
    expect(row).not.toMatch(/import\s+["'][^"']+\.css["']/);
    const styleObjects = row.match(/style=\{\{/g) ?? [];
    expect(styleObjects).toHaveLength(1);
    expect(row).toMatch(/style=\{\{\s*backgroundColor:\s*color\s*\}\}/);
  });
});

describe("Neighbouring Dashboard panels are untouched", () => {
  it("keeps the C1c status distribution and its nine legend rows", () => {
    render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const panel = document.querySelector("[data-status-distribution]")!;
    expect(panel).toBeInTheDocument();
    expect(within(panel as HTMLElement).getAllByRole("listitem")).toHaveLength(9);
    expect(panel.textContent).toMatch(/Task Status Distribution/);
  });

  it("keeps the C1a Completion Trends chart and its buckets", () => {
    render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );

    expect(document.querySelectorAll("[data-trend-bucket]")).toHaveLength(3);
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/);
  });

  it("keeps the Dashboard section order: executive row, analytics, lower, operational details", () => {
    const { container } = render(<SuperAdminDashboard overview={makeSuperAdminOverview()} />);

    const overview = container.querySelector("[data-dashboard-overview-content]")!;
    const execBand = overview.querySelector("[data-exec-kpi-band]")!;
    const band = overview.querySelector("[data-kpi-band]")!;
    const analytics = overview.querySelector("[data-dashboard-analytics]")!;
    const lower = overview.querySelector("[data-dashboard-lower]")!;
    const details = overview.querySelector("[data-operational-details]")!;

    /*
     * UI-D05-VP5-A: the compact executive row leads the overview and the detailed
     * operational card band moved into a disclosure after the lower panels, so it
     * can no longer push the analytics row down. Reading order stays
     * summary -> analytics -> lower -> details.
     */
    expect(overview.children[0].contains(execBand)).toBe(true);
    expect(
      execBand.compareDocumentPosition(analytics) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      analytics.compareDocumentPosition(lower) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(lower.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(details.contains(band)).toBe(true);
  });
});
