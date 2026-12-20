import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardAnalytics } from "@/features/dashboard/components/DashboardAnalytics";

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

const analyticsState = (role: "SUPER_ADMIN" | "ADMIN" | "MEMBER") => ({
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
  normalizedOverview: null,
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
});

describe("DashboardAnalytics no longer hosts the AI brief", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(["SUPER_ADMIN", "ADMIN", "MEMBER"] as const)(
    "renders no AI brief and never consumes its hook for %s",
    (role) => {
      mocks.useDashboardAnalytics.mockReturnValue(analyticsState(role));
      render(<DashboardAnalytics />);

      expect(
        screen.queryByRole("heading", { name: "AI Operations Brief" }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Generate Brief" })).not.toBeInTheDocument();
      expect(mocks.useDashboardAiBrief).not.toHaveBeenCalled();
    },
  );
});
