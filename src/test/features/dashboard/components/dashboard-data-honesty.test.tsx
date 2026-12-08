import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AskOperixContext } from "@/components/layout/DashboardShell/ask-operix-context";
import { ManagementReportStatusBreakdown } from "@/features/dashboard/components/BreakdownCards/ManagementReportStatusBreakdown";
import { DashboardAnalytics } from "@/features/dashboard/components/DashboardAnalytics";
import { DashboardAnalyticsHeader } from "@/features/dashboard/components/DashboardAnalyticsHeader/DashboardAnalyticsHeader";
import { DashboardAttention } from "@/features/dashboard/components/DashboardAttention";
import type {
  DashboardWorkloadResponse,
  ReportStatusCounts,
} from "@/features/dashboard/types/dashboard.types";
import { extractActivePriorityCounts } from "@/features/dashboard/utils/dashboard-breakdown-helpers";
import {
  makeAdminOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
} from "@/test/support/fixtures/dashboard";

const mocks = vi.hoisted(() => ({
  useDashboardAnalytics: vi.fn(),
  useDashboardTopContributors: vi.fn(),
}));

vi.mock("@/features/dashboard/hooks/use-dashboard-analytics", () => ({
  useDashboardAnalytics: mocks.useDashboardAnalytics,
}));

vi.mock("@/features/dashboard/hooks/use-dashboard-top-contributors", () => ({
  useDashboardTopContributors: mocks.useDashboardTopContributors,
}));

const PRIORITIES = { LOW: 5, MEDIUM: 20, HIGH: 17, URGENT: 6 };
const ZEROS = { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 };

/** Shapes copied from `Operix-Backend/src/modules/dashboard/dashboard.interface.ts`. */
const memberWorkload = (activePriorityCounts: unknown) =>
  ({
    role: "MEMBER",
    self: { memberId: "m", activePriorityCounts },
  }) as unknown as DashboardWorkloadResponse;

const adminWorkload = (activePriorityCounts: unknown) =>
  ({
    role: "ADMIN",
    teamSummary: { workload: { activePriorityCounts } },
    byMember: { data: [{ activePriorityCounts: PRIORITIES }] },
  }) as unknown as DashboardWorkloadResponse;

const state = (role: "ADMIN" | "MEMBER", workloadState: Record<string, unknown>) => ({
  viewer: { userId: "viewer", role, status: "ACTIVE", scope: { type: "GLOBAL" } },
  hydrationStatus: "AUTHENTICATED",
  profileName: "Operix User",
  normalizedOverview: role === "ADMIN" ? makeAdminOverview() : makeMemberOverview(),
  overviewState: { loading: false, error: null, refresh: vi.fn() },
  workloadState: {
    loading: false,
    error: null,
    workload: null,
    refresh: vi.fn(),
    ...workloadState,
  },
  trendState: {
    loading: false,
    error: null,
    trends: null,
    days: 7,
    setDays: vi.fn(),
    refresh: vi.fn(),
  },
  tasksState: {
    // A page-1 sample that must never be presented as the priority population.
    tasks: [{ status: "ASSIGNED", priority: "URGENT" }],
    refresh: vi.fn(),
  },
});

const priorityPanel = () =>
  document.querySelector<HTMLElement>('[data-breakdown-panel="priority"]')!;
const values = () =>
  [...priorityPanel().querySelectorAll("[data-breakdown-value]")].map((node) => node.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useDashboardTopContributors.mockReturnValue({
    contributors: null,
    loading: false,
    error: null,
    refresh: vi.fn(),
  });
});

describe("priority counts come only from a complete server figure", () => {
  it("reads the Member counts where the backend actually sends them", () => {
    expect(extractActivePriorityCounts(null, memberWorkload(PRIORITIES))).toEqual(PRIORITIES);
  });

  it("reads the Admin team summary and never sums the paginated member rows", () => {
    expect(extractActivePriorityCounts(null, adminWorkload(ZEROS))).toEqual(ZEROS);
    expect(extractActivePriorityCounts(null, adminWorkload(undefined))).toBeNull();
  });

  it.each([undefined, {}, { LOW: 1 }, { ...ZEROS, URGENT: -1 }, { ...ZEROS, LOW: "1" }])(
    "treats %j as unavailable",
    (value) => {
      expect(extractActivePriorityCounts(null, memberWorkload(value))).toBeNull();
    },
  );
});

describe("priority panel states", () => {
  it.each(["ADMIN", "MEMBER"] as const)(
    "prints an em dash, never zero or a sample, when the %s workload read fails",
    (role) => {
      mocks.useDashboardAnalytics.mockReturnValue(
        state(role, {
          error: new Error("down"),
          // Stale data from before the failure must not be shown either.
          workload: role === "ADMIN" ? adminWorkload(PRIORITIES) : memberWorkload(PRIORITIES),
        }),
      );
      render(<DashboardAnalytics />);

      expect(values()).toEqual(Array(4).fill("—Unavailable"));
      expect(priorityPanel()).toHaveTextContent("Priority data is unavailable right now.");
      expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    },
  );

  it("says it is loading while no figure has arrived", () => {
    mocks.useDashboardAnalytics.mockReturnValue(state("MEMBER", { loading: true }));
    render(<DashboardAnalytics />);

    expect(priorityPanel()).toHaveTextContent("Loading priority data…");
    expect(values()).toEqual(Array(4).fill("—Unavailable"));
  });

  it("ignores a workload response left over from another role", () => {
    mocks.useDashboardAnalytics.mockReturnValue(
      state("MEMBER", { workload: adminWorkload(PRIORITIES) }),
    );
    render(<DashboardAnalytics />);

    expect(values()).toEqual(Array(4).fill("—Unavailable"));
  });

  it("keeps a genuine zero as zero", () => {
    mocks.useDashboardAnalytics.mockReturnValue(
      state("MEMBER", { workload: memberWorkload(ZEROS) }),
    );
    render(<DashboardAnalytics />);

    expect(values()).toEqual(Array(4).fill("0 (0%)"));
  });
});

describe("management report counts", () => {
  it("prints no zero for a missing status map", () => {
    const { container } = render(
      <ManagementReportStatusBreakdown counts={{} as ReportStatusCounts} />,
    );

    expect(container).toHaveTextContent("Report status data is unavailable right now.");
    expect(within(container).getAllByText("Unavailable")).toHaveLength(5);
    expect(container.textContent).not.toMatch(/0 \(0%\)/);
  });
});

describe("attention banner with nothing overdue", () => {
  it("reassures without a warning or an action", () => {
    render(
      <DashboardAttention
        overview={makeSuperAdminOverview({ overdueTasks: 0 })}
        loading={false}
        canViewTasks
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("All clear: No overdue tasks");
    expect(screen.getByRole("status")).not.toHaveTextContent("Attention");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("claims nothing is clear when the figure is unavailable", () => {
    render(<DashboardAttention overview={null} loading={false} canViewTasks />);

    expect(screen.getByRole("status")).not.toHaveTextContent("All clear");
  });
});

describe("Ask Operix beside the snapshot date", () => {
  const header = (
    <DashboardAnalyticsHeader role="MEMBER" overview={makeMemberOverview()} displayName="User" />
  );

  it("opens the assistant the shell provides", () => {
    const open = vi.fn();
    render(<AskOperixContext.Provider value={open}>{header}</AskOperixContext.Provider>);

    fireEvent.click(screen.getByRole("button", { name: "Ask Operix" }));
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("is not rendered when nothing could handle it", () => {
    render(header);

    // UI-CAL-S1: the snapshot chip is now a button, so scope this to Ask Operix.
    expect(screen.queryByRole("button", { name: /ask operix/i })).not.toBeInTheDocument();
  });
});
