import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardAnalytics } from "@/features/dashboard/components/DashboardAnalytics";
import { DashboardAnalyticsHeader } from "@/features/dashboard/components/DashboardAnalyticsHeader/DashboardAnalyticsHeader";
import {
  makeAdminOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
} from "@/test/support/fixtures/dashboard";

/**
 * Dashboard heading hierarchy and section independence (UI-D04-A).
 *
 * The page keeps exactly one `h1`, the hero states the viewer's real scope and
 * snapshot date, the AI brief follows the measured Overview, and a failing trend
 * request no longer hides KPI values.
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

describe("Dashboard hero", () => {
  it("renders one h1, the role identifier, the scope and the snapshot date", () => {
    render(<DashboardAnalyticsHeader role="SUPER_ADMIN" overview={makeSuperAdminOverview()} />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Dashboard");
    expect(screen.getByText("Super Admin / Chief")).toBeInTheDocument();
    expect(screen.getByText("Organization-wide overview")).toBeInTheDocument();
    expect(screen.getByText("As of")).toBeInTheDocument();
    expect(screen.getByText("23 Aug 2026")).toBeInTheDocument();
  });

  it("has no date-picker trigger and never renders a loading placeholder as a date", () => {
    const { container } = render(
      <DashboardAnalyticsHeader role="ADMIN" overview={makeAdminOverview()} />,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Select overview snapshot date")).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Loading\.\.\./);
    expect(screen.getByText("Team overview for your assigned scope")).toBeInTheDocument();
  });

  it("shows a neutral placeholder when the snapshot date is unavailable", () => {
    render(<DashboardAnalyticsHeader role="MEMBER" overview={null} />);

    expect(screen.getByText("Snapshot date unavailable")).toBeInTheDocument();
    expect(screen.getByText("Your personal work overview")).toBeInTheDocument();
    expect(screen.queryByText(/Loading/)).not.toBeInTheDocument();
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

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Dashboard");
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
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Dashboard");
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
