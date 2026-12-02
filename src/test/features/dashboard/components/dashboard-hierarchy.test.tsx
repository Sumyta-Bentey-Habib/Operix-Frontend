import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardAnalytics } from "@/features/dashboard/components/DashboardAnalytics";
import { DashboardAttention } from "@/features/dashboard/components/DashboardAttention";
import {
  DashboardAnalyticsHeader,
  resolveDashboardGreetingPeriod,
} from "@/features/dashboard/components/DashboardAnalyticsHeader/DashboardAnalyticsHeader";
import {
  makeAdminOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
} from "@/test/support/fixtures/dashboard";

/**
 * Dashboard heading hierarchy and section independence (UI-D04-A, UI-D05-VP1).
 *
 * The page keeps exactly one `h1` - the greeting - the introduction states the
 * viewer's real scope in one line, the AI brief follows the measured Overview,
 * and a failing trend request does not hide KPI values.
 */

const mocks = vi.hoisted(() => ({
  useDashboardAnalytics: vi.fn(),
  useDashboardAiBrief: vi.fn(),
}));

vi.mock("@/features/dashboard/hooks/use-dashboard-analytics", () => ({
  useDashboardAnalytics: mocks.useDashboardAnalytics,
}));

vi.mock("@/features/dashboard/hooks/use-dashboard-ai-brief", () => ({
  useDashboardAiBrief: mocks.useDashboardAiBrief,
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
  normalizedOverview: role === "SUPER_ADMIN" ? makeSuperAdminOverview() : null,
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
    trends: null,
    days: 7 as const,
    setDays: vi.fn(),
    refresh: vi.fn(),
  },
  tasksState: { tasks: [], refresh: vi.fn() },
  ...overrides,
});

describe("Dashboard introduction (UI-D05-VP1)", () => {
  const GREETING = /^(Good morning|Good afternoon|Good evening)/;

  it("greets the authenticated viewer by name and keeps exactly one h1", () => {
    render(
      <DashboardAnalyticsHeader
        role="SUPER_ADMIN"
        overview={makeSuperAdminOverview()}
        displayName="Avijit Dey"
      />,
    );

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0].textContent).toMatch(GREETING);
    expect(headings[0].textContent).toContain("Avijit Dey");
  });

  it("falls back to a name-free greeting when the profile name is unavailable", () => {
    render(<DashboardAnalyticsHeader role="MEMBER" overview={null} displayName={null} />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toMatch(GREETING);
    // No dangling comma and no identifier masquerading as a name.
    expect(heading.textContent).not.toContain(",");
    expect(heading.textContent).not.toMatch(/USR-|@/);
  });

  it("does not repeat the role as a chip beside the greeting", () => {
    const { container } = render(
      <DashboardAnalyticsHeader
        role="SUPER_ADMIN"
        overview={makeSuperAdminOverview()}
        displayName="Operix User"
      />,
    );

    expect(screen.queryByText("Super Admin / Chief")).not.toBeInTheDocument();
    expect(container.querySelector("[data-dashboard-intro] [data-role]")).toBeNull();
  });

  it.each([
    ["SUPER_ADMIN", "Here's what's happening across Operix today."],
    ["ADMIN", "Here's what's happening across your assigned teams today."],
    ["MEMBER", "Here's what's happening with your work today."],
  ] as const)("states the %s scope in one subtitle", (role, expected) => {
    render(<DashboardAnalyticsHeader role={role} overview={null} displayName="Operix User" />);

    expect(screen.getByText(expected)).toBeInTheDocument();
    // The old separate scope sentence and role chip are gone.
    expect(screen.queryByText("Organization-wide overview")).not.toBeInTheDocument();
    expect(screen.queryByText("Team overview for your assigned scope")).not.toBeInTheDocument();
    expect(screen.queryByText("Your personal work overview")).not.toBeInTheDocument();
  });

  it("keeps the measured snapshot date and never renders a loading placeholder as a date", () => {
    const { rerender } = render(
      <DashboardAnalyticsHeader
        role="ADMIN"
        overview={makeAdminOverview()}
        displayName="Operix User"
      />,
    );

    expect(screen.getByText("06 Sept 2026")).toBeInTheDocument();

    rerender(<DashboardAnalyticsHeader role="MEMBER" overview={null} displayName="Operix User" />);
    expect(screen.getByText("Snapshot date unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/Loading/)).not.toBeInTheDocument();
  });

  it("has no date-picker trigger and no invented period filter", () => {
    render(
      <DashboardAnalyticsHeader
        role="ADMIN"
        overview={makeAdminOverview()}
        displayName="Operix User"
      />,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/Last 30 Days/i)).not.toBeInTheDocument();
  });

  it.each([
    [new Date(2026, 10, 30, 0, 0), "morning"],
    [new Date(2026, 10, 30, 9, 30), "morning"],
    [new Date(2026, 10, 30, 11, 59), "morning"],
    [new Date(2026, 10, 30, 12, 0), "afternoon"],
    [new Date(2026, 10, 30, 17, 59), "afternoon"],
    [new Date(2026, 10, 30, 18, 0), "evening"],
    [new Date(2026, 10, 30, 23, 59), "evening"],
  ] as const)("resolves the local hour %s to %s", (date, expected) => {
    expect(resolveDashboardGreetingPeriod(date)).toBe(expected);
  });

  it("returns no period for an unusable clock", () => {
    expect(resolveDashboardGreetingPeriod(new Date(Number.NaN))).toBeNull();
  });
});

describe("Dashboard attention band", () => {
  it.each([
    [makeSuperAdminOverview({ overdueTasks: 12 }), "12 tasks are overdue"],
    [makeAdminOverview({ overdueTasks: 4 }), "4 tasks are overdue"],
    [makeMemberOverview({ myOverdueTasks: 1 }), "1 task is overdue"],
  ] as const)("states the genuine scoped overdue count", (overview, message) => {
    render(<DashboardAttention overview={overview} loading={false} canViewTasks />);
    expect(screen.getByRole("status")).toHaveTextContent(message);
    expect(screen.getByRole("link", { name: "View Tasks" })).toHaveAttribute("href", "/tasks");
  });

  it("distinguishes zero, loading, and unavailable without a fake action", () => {
    const { rerender } = render(
      <DashboardAttention
        overview={makeSuperAdminOverview({ overdueTasks: 0 })}
        loading={false}
        canViewTasks
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("No overdue tasks");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    rerender(<DashboardAttention overview={null} loading canViewTasks />);
    expect(screen.getByRole("status")).toHaveTextContent("Checking for overdue tasks");
    rerender(<DashboardAttention overview={null} loading={false} canViewTasks />);
    expect(screen.getByRole("status")).toHaveTextContent("information is unavailable");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("does not link to Tasks when the viewer cannot reach it", () => {
    render(
      <DashboardAttention
        overview={makeMemberOverview({ myOverdueTasks: 1 })}
        loading={false}
        canViewTasks={false}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("1 task is overdue");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("Dashboard composition", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useDashboardAiBrief.mockReturnValue({
      brief: null,
      pending: false,
      error: null,
      generate: vi.fn(),
      refresh: vi.fn(),
    });
  });

  it("renders exactly one page-level h1 for the whole Dashboard", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    render(<DashboardAnalytics />);

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0].textContent).toMatch(
      /^(Good morning|Good afternoon|Good evening), Operix User/,
    );
  });

  it("drops the redundant Overview band but keeps its heading in the document outline", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    render(<DashboardAnalytics />);

    const overviewHeading = screen.getByRole("heading", { name: "Overview" });
    // Visually removed (sr-only), still reachable for screen-reader navigation.
    expect(overviewHeading.parentElement?.className).toContain("sr-only");
    // The repeated executive sentence is gone rather than hidden.
    expect(
      screen.queryByText("Executive operational overview and performance trends."),
    ).not.toBeInTheDocument();
  });

  it("places the AI brief after Overview and before Workload", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("SUPER_ADMIN"));
    render(<DashboardAnalytics />);

    const overview = screen.getByRole("heading", { name: "Overview" });
    const aiBrief = screen.getByRole("heading", { name: "AI Operations Brief" });
    const workload = screen.getByRole("heading", { name: "Workload" });

    expect(
      overview.compareDocumentPosition(aiBrief) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      aiBrief.compareDocumentPosition(workload) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("does not expose the AI brief to Members and keeps the order intact", () => {
    mocks.useDashboardAnalytics.mockReturnValue(analyticsState("MEMBER"));
    render(<DashboardAnalytics />);

    expect(screen.queryByRole("heading", { name: "AI Operations Brief" })).not.toBeInTheDocument();
    expect(mocks.useDashboardAiBrief).toHaveBeenCalledWith("LAST_7_DAYS", false);
    expect(screen.getByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Workload" })).toBeInTheDocument();
  });

  it("keeps KPI values visible when only the completion trend fails", () => {
    mocks.useDashboardAnalytics.mockReturnValue(
      analyticsState("SUPER_ADMIN", {
        trendState: {
          loading: false,
          error: new Error("trends down"),
          trends: null,
          days: 7 as const,
          setDays: vi.fn(),
          refresh: vi.fn(),
        },
      }),
    );
    render(<DashboardAnalytics />);

    // KPI band survived the trend failure.
    expect(screen.getAllByRole("article").length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText("47.25%")).toBeInTheDocument();

    // The failure is a non-blocking notice, not an error screen.
    expect(
      screen.getByText(
        "Completion trend is unavailable right now. Overview metrics are still current.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Unable to load Dashboard data. Try again.")).not.toBeInTheDocument();
  });

  it("shows the loading state for the Overview without hiding the hero", () => {
    mocks.useDashboardAnalytics.mockReturnValue(
      analyticsState("SUPER_ADMIN", {
        normalizedOverview: null,
        overviewState: { loading: true, error: null, refresh: vi.fn() },
      }),
    );
    render(<DashboardAnalytics />);

    expect(screen.getByText("Loading Overview...")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Operix User");
  });

  it("shows an error with retry when the Overview request fails", () => {
    mocks.useDashboardAnalytics.mockReturnValue(
      analyticsState("SUPER_ADMIN", {
        normalizedOverview: null,
        overviewState: { loading: false, error: new Error("boom"), refresh: vi.fn() },
      }),
    );
    render(<DashboardAnalytics />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Unable to load Dashboard data. Try again.",
    );
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("explains an unavailable Overview in user language without a second heading", () => {
    mocks.useDashboardAnalytics.mockReturnValue(
      analyticsState("SUPER_ADMIN", { normalizedOverview: null }),
    );
    render(<DashboardAnalytics />);

    expect(screen.getByText("Overview information is unavailable right now.")).toBeInTheDocument();
    expect(screen.queryByText(/was returned/i)).not.toBeInTheDocument();
    // The message must not introduce a second heading inside the section.
    expect(
      screen.queryByRole("heading", { name: "Overview information is unavailable right now." }),
    ).not.toBeInTheDocument();
  });

  it("keeps Member values intact and never exposes another role's data", () => {
    mocks.useDashboardAnalytics.mockReturnValue(
      analyticsState("MEMBER", {
        normalizedOverview: makeMemberOverview(),
      }),
    );
    render(<DashboardAnalytics />);

    expect(screen.getByText("66.67%")).toBeInTheDocument();
    expect(screen.getByText("Total: 12")).toBeInTheDocument();
    expect(screen.queryByText(/Super Admin \/ Chief/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Total Admins/)).not.toBeInTheDocument();
  });
});
