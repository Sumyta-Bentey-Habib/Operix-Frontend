import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardAnalytics } from "@/features/dashboard/components/DashboardAnalytics";
import { AdminDashboard } from "@/features/dashboard/components/RoleDashboards/AdminDashboard";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import {
  makeAdminOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
  makeTopContributors,
  makeTrends,
} from "@/test/support/fixtures/dashboard";

/**
 * Dashboard page composition (UI-D05-C1b).
 *
 * The slice is structural: the page introduction stops being a hero card, the
 * Overview is no longer one large card wrapped around every panel, the analytical
 * row sizes from its own container, the lower row stretches both of its panels to a
 * shared bottom edge, and a missing trend no longer leaves an empty grid cell. Data,
 * permissions, requests and panel contents are unchanged, so these tests assert
 * composition and the CSS contracts that deliver it.
 */

const mocks = vi.hoisted(() => ({
  useDashboardAnalytics: vi.fn(),
  useDashboardAiBrief: vi.fn(),
  useDashboardTopContributors: vi.fn(),
}));

vi.mock("@/features/dashboard/hooks/use-dashboard-analytics", () => ({
  useDashboardAnalytics: mocks.useDashboardAnalytics,
}));

vi.mock("@/features/dashboard/hooks/use-dashboard-ai-brief", () => ({
  useDashboardAiBrief: mocks.useDashboardAiBrief,
}));

vi.mock("@/features/dashboard/hooks/use-dashboard-top-contributors", () => ({
  useDashboardTopContributors: mocks.useDashboardTopContributors,
}));

const analyticsState = (
  role: "SUPER_ADMIN" | "ADMIN" | "MEMBER",
  overrides: Record<string, unknown> = {},
) => ({
  viewer: {
    userId: `${role.toLowerCase()}-viewer`,
    role,
    status: "ACTIVE" as const,
    scope:
      role === "ADMIN"
        ? { type: "ADMIN" as const, teamIds: ["team-1"] }
        : role === "MEMBER"
          ? { type: "MEMBER" as const, teamId: "team-1" }
          : { type: "GLOBAL" as const },
  },
  hydrationStatus: "AUTHENTICATED" as const,
  displayName: "Operix User",
  profileName: "Operix User",
  selectedSnapshotDate: undefined,
  setSelectedSnapshotDate: vi.fn(),
  normalizedOverview:
    role === "SUPER_ADMIN"
      ? makeSuperAdminOverview()
      : role === "ADMIN"
        ? makeAdminOverview()
        : makeMemberOverview(),
  overviewState: { loading: false, error: null, refresh: vi.fn() },
  workloadState: {
    loading: false,
    error: null,
    workload: null,
    refresh: vi.fn(),
    setPage: vi.fn(),
  },
  trendState: {
    loading: false,
    error: null,
    trends: makeTrends(),
    days: 7 as const,
    setDays: vi.fn(),
    refresh: vi.fn(),
  },
  tasksState: { tasks: [], refresh: vi.fn() },
  ...overrides,
});

const CSS_PATH = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components/DashboardAnalytics.module.css",
);

/** Declarations of the first rule whose selector matches exactly. */
const cssRule = (css: string, selector: string): string => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  return match?.[1] ?? "";
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useDashboardAiBrief.mockReturnValue({
    brief: null,
    pending: false,
    error: null,
    generate: vi.fn(),
    refresh: vi.fn(),
  });
  mocks.useDashboardTopContributors.mockReturnValue({
    contributors: makeTopContributors(),
    loading: false,
    error: null,
    refresh: vi.fn(),
  });
});

describe("Dashboard page composition (UI-D05-C1b)", () => {
  it("lays the page out as header band, KPI row, analytics row, lower row, brief, workload", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    const { container } = render(<DashboardAnalytics />);

    const intro = container.querySelector("[data-dashboard-intro]");
    const overviewContent = container.querySelector("[data-dashboard-overview-content]");
    const analyticsRow = container.querySelector("[data-dashboard-analytics]");
    const lowerRow = container.querySelector("[data-dashboard-lower]");
    const workloadHeading = screen.getByRole("heading", { name: "Workload" });
    const aiBriefHeading = screen.getByRole("heading", { name: "AI Operations Brief" });

    expect(intro).toBeInTheDocument();
    expect(overviewContent).toBeInTheDocument();
    expect(analyticsRow).toBeInTheDocument();
    expect(lowerRow).toBeInTheDocument();

    // The band comes first, then the measured content.
    expect(
      intro!.compareDocumentPosition(overviewContent!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // Lower operational row closes the Overview, then the advisory brief, then Workload.
    expect(
      lowerRow!.compareDocumentPosition(aiBriefHeading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      aiBriefHeading.compareDocumentPosition(workloadHeading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps exactly one h1, the real snapshot date and no promotional banner", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    const { container } = render(<DashboardAnalytics />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Operix User");
    expect(screen.getByText("23 Aug 2026")).toBeInTheDocument();

    // A marketing sentence is not operational data: it was removed with the hero.
    expect(container.textContent).not.toMatch(/Direct Operational Data Stream/i);
  });

  it("keeps the three analytical panels in the approved order", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    const { container } = render(<DashboardAnalytics />);

    const analyticsRow = container.querySelector("[data-dashboard-analytics]")!;
    const panels = [...analyticsRow.children];

    expect(panels).toHaveLength(3);
    expect(panels[0].querySelector("h3")).toHaveTextContent("Top Contributors");
    expect(panels[1].querySelector("h3")).toHaveTextContent("Completion Trends");
    expect(panels[2].querySelector("h3")).toHaveTextContent("Task Status Distribution");
  });

  it("requests the leaderboard only once a viewer exists", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    render(<DashboardAnalytics />);

    expect(mocks.useDashboardTopContributors).toHaveBeenCalledWith(
      true,
      "SUPER_ADMIN:super_admin-viewer",
    );
  });

  it("keeps the role-specific lower operational panels", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    const { unmount } = render(<DashboardAnalytics />);

    let lower = document.querySelector("[data-dashboard-lower]")!;
    expect(lower.children).toHaveLength(2);
    expect(lower.textContent).toMatch(/Management Reports Breakdown/);
    expect(lower.textContent).toMatch(/Recent Activity/);
    unmount();

    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("MEMBER"));
    render(<DashboardAnalytics />);
    lower = document.querySelector("[data-dashboard-lower]")!;
    expect(lower.textContent).toMatch(/Active Tasks by Priority/);
    expect(lower.textContent).toMatch(/Recent Notifications/);
  });

  it("renders four KPI cards for every role and keeps them inside the Overview row", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    const { unmount } = render(<DashboardAnalytics />);

    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(document.querySelectorAll("[data-dashboard-overview-content] article")).toHaveLength(4);
    unmount();

    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("ADMIN"));
    const admin = render(<DashboardAnalytics />);
    expect(screen.getAllByRole("article")).toHaveLength(4);
    admin.unmount();

    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("MEMBER"));
    render(<DashboardAnalytics />);
    expect(screen.getAllByRole("article")).toHaveLength(4);
  });

  it("gives the remaining analytical panel the full row when the trend is unavailable", () => {
    // Admin and Member render no chart at all when `/dashboard/trends` fails;
    // before UI-D05-C1b that left an empty grid cell beside the distribution.
    render(<MemberDashboard overview={makeMemberOverview()} trends={null} />);

    const analyticsRow = document.querySelector("[data-dashboard-analytics]")!;

    expect(analyticsRow.children).toHaveLength(1);
    expect(analyticsRow.textContent).toMatch(/Task Status Distribution/);
    expect(analyticsRow.textContent).not.toMatch(/Completion Trends/);
  });

  it("keeps the AI Brief for authorized roles only", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    const { unmount } = render(<DashboardAnalytics />);
    expect(screen.getByRole("heading", { name: "AI Operations Brief" })).toBeInTheDocument();
    expect(mocks.useDashboardAiBrief).toHaveBeenCalledWith("LAST_7_DAYS", true);
    unmount();

    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("MEMBER"));
    render(<DashboardAnalytics />);
    expect(screen.queryByRole("heading", { name: "AI Operations Brief" })).not.toBeInTheDocument();
    expect(mocks.useDashboardAiBrief).toHaveBeenCalledWith("LAST_7_DAYS", false);
  });

  it("still renders Workload and its independent state after the core composition", () => {
    mocks.useDashboardAnalytics.mockReturnValue(
      analyticsState("SUPER_ADMIN", {
        workloadState: {
          loading: false,
          error: null,
          workload: null,
          refresh: vi.fn(),
          setPage: vi.fn(),
        },
      }),
    );
    const { container } = render(<DashboardAnalytics />);

    expect(screen.getByRole("heading", { name: "Workload" })).toBeInTheDocument();
    expect(container.textContent).toMatch(/Workload information is unavailable right now\./);
  });
});

describe("Dashboard layout stylesheet contracts (UI-D05-C1b)", () => {
  it("paints neither the introduction nor the Overview wrapper as a card", () => {
    // Comments are stripped so the explanatory prose cannot satisfy an assertion.
    const css = readFileSync(CSS_PATH, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

    // The hero card is gone entirely - no rule may bring it back.
    expect(css).not.toMatch(/\.hero\b/);

    const card = cssRule(css, ".card");
    // A card look needs a radius, a shadow and a surface; all three are reset.
    expect(card).toMatch(/(^|\n)\s*border:\s*0;/);
    expect(card).toMatch(/(^|\n)\s*border-radius:\s*0;/);
    expect(card).toMatch(/(^|\n)\s*box-shadow:\s*none;/);
    expect(card).toMatch(/(^|\n)\s*background:\s*transparent;/);
    expect(card).toMatch(/(^|\n)\s*padding:\s*0;/);

    const intro = cssRule(css, ".intro");
    expect(intro).not.toMatch(/border:/);
    expect(intro).not.toMatch(/box-shadow:/);
    expect(intro).not.toMatch(/border-radius:/);
  });

  it("keeps the legacy row modules intact while both rows size from their own container", () => {
    const css = readFileSync(CSS_PATH, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

    // The legacy module is deliberately left byte-identical: `.modernMiddleGrid` is
    // no longer consumed at all and `.modernBottomGrid` stopped being applied in
    // UI-D05-VP5-D2. Editing either rule is a separate, owner-authorized cleanup.
    expect(cssRule(css, ".modernMiddleGrid")).toMatch(/align-items:\s*start;/);
    expect(cssRule(css, ".modernBottomGrid")).toMatch(/align-items:\s*start;/);

    // The lower row is now Tailwind-owned: a container query on the row's own width
    // and real grid stretch, so both panels share one bottom edge.
    const lowerRow = readFileSync(
      path.resolve(
        import.meta.dirname,
        "../../../../features/dashboard/components/RoleDashboards/DashboardLowerRow.tsx",
      ),
      "utf8",
    );
    expect(lowerRow).toContain("@container/lower");
    expect(lowerRow).toContain("@min-[860px]/lower:grid-cols-2");
    expect(lowerRow).toContain("grid-cols-1");
    expect(lowerRow).not.toMatch(/items-start/);

    // A single remaining panel spans the row instead of leaving a blank cell.
    expect(css).toMatch(/\.modernMiddleGrid\s*>\s*:only-child\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/);
  });

  it("keeps the page track shrinkable so a wide child cannot overflow it", () => {
    const css = readFileSync(CSS_PATH, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

    expect(cssRule(css, ".layout")).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(cssRule(css, ".card")).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  });
});

describe("Role dashboards keep their data semantics", () => {
  it("renders the same KPI values and trends as before the layout change", () => {
    render(
      <SuperAdminDashboard overview={makeSuperAdminOverview()} trends={makeTrends()} days={7} />,
    );

    expect(screen.getByText("47.25%")).toBeInTheDocument();
    expect(screen.getByText("Total: 100")).toBeInTheDocument();
    expect(document.querySelectorAll("article")).toHaveLength(4);
    expect(document.querySelectorAll("[data-trend-bucket]")).toHaveLength(3);
  });

  it("never invents a chart when the trend payload is absent", () => {
    render(<AdminDashboard overview={makeAdminOverview()} trends={null} />);

    expect(document.querySelectorAll("[data-trend-bucket]")).toHaveLength(0);
    expect(document.querySelector("[data-dashboard-analytics]")!.children).toHaveLength(1);
  });
});
