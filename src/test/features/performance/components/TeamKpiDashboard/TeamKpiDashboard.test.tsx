import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TeamKpiDashboard } from "@/features/performance/components/TeamKpiDashboard/TeamKpiDashboard";

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
}));

vi.mock("@/features/files/utils/browser-download", () => ({
  triggerBrowserDownload: mocks.download,
}));

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const AS_OF = "2026-12-10T10:00:00.000Z";
const team = { id: "team-1", name: "Operations" };

const performance = {
  totalTasks: 214,
  eligibleTasks: 206,
  completedTasks: 178,
  cancelledTasks: 8,
  completionRate: 86.41,
  onTimeCompleted: 142,
  lateCompleted: 27,
  completedWithDeadline: 169,
  completedWithoutDeadline: 9,
  onTimeRate: 84.02,
  revisionCount: 24,
  tasksWithRevision: 19,
  averageCompletionMinutes: 2246,
  completionTimeSampleCount: 160,
};

const statusCounts = {
  PENDING: 3,
  ASSIGNED: 2,
  IN_PROGRESS: 12,
  SUBMITTED: 3,
  UNDER_REVIEW: 4,
  COMPLETED: 178,
  REVISION_REQUIRED: 3,
  RESUBMITTED: 1,
  CANCELLED: 8,
};

const emptyStatusCounts = Object.fromEntries(
  Object.keys(statusCounts).map((key) => [key, 0]),
) as typeof statusCounts;

const teamPerformance = {
  team: {
    id: "team-1",
    name: "Operations",
    adminId: "admin-1",
    adminName: "Priya Mehta",
    memberCount: 3,
    activeMemberCount: 2,
  },
  performance,
  workload: {
    activeTasks: 28,
    overdueTasks: 3,
    statusCounts,
    activePriorityCounts: { LOW: 4, MEDIUM: 11, HIGH: 9, URGENT: 4 },
  },
  metricContext: { performanceWindow: "ALL_TIME" as const, asOf: AS_OF },
};

const memberPerformance = (id: string, name: string, completed: number, eligible: number) => ({
  member: {
    id,
    name,
    employeeId: `EMP-${id}`,
    designation: "Executive",
    status: "ACTIVE" as const,
    teamId: "team-1",
    teamName: "Operations",
  },
  performance: {
    ...performance,
    totalTasks: eligible,
    eligibleTasks: eligible,
    completedTasks: completed,
    cancelledTasks: 0,
    completionRate: eligible ? (completed / eligible) * 100 : null,
  },
  workload: {
    activeTasks: 1,
    overdueTasks: 0,
    statusCounts: emptyStatusCounts,
    activePriorityCounts: { LOW: 0, MEDIUM: 1, HIGH: 0, URGENT: 0 },
  },
});

const members = {
  teamId: "team-1",
  data: [
    memberPerformance("m3", "Neha Zaveri", 18, 22),
    memberPerformance("m1", "Arnab Dey", 38, 40),
    memberPerformance("m2", "Rohan Sharma", 26, 30),
  ],
  metricContext: { performanceWindow: "ALL_TIME", asOf: AS_OF },
};

const workspace = {
  period: "2026-12",
  currentPeriod: "2026-12",
  objectives: [
    {
      id: "o1",
      title: "Clear the Q4 compliance backlog",
      team,
      eligible: 46,
      completed: 38,
      progress: 82.61,
    },
  ],
  objectivesTruncated: false,
  targets: [
    {
      id: "t1",
      team,
      metric: "COMPLETED_TASKS" as const,
      target: 200,
      actual: 178,
      variance: -22,
      attainment: 89,
      met: false,
    },
  ],
  monthly: [
    { period: "2026-11", configured: 1, measurable: 1, met: 1, percent: 100 },
    { period: "2026-12", configured: 1, measurable: 1, met: 0, percent: 0 },
  ],
  insights: ["0 of 1 measurable targets met for 2026-12."],
  recommendations: [],
};

const emptyWorkspace = {
  ...workspace,
  objectives: [],
  targets: [],
  monthly: [],
  insights: [],
};

const emptyPerformance = {
  ...teamPerformance,
  performance: {
    ...performance,
    totalTasks: 0,
    eligibleTasks: 0,
    completedTasks: 0,
    cancelledTasks: 0,
    completionRate: null,
    onTimeCompleted: 0,
    lateCompleted: 0,
    completedWithDeadline: 0,
    completedWithoutDeadline: 0,
    onTimeRate: null,
    revisionCount: 0,
    tasksWithRevision: 0,
    averageCompletionMinutes: null,
    completionTimeSampleCount: 0,
  },
  workload: {
    activeTasks: 0,
    overdueTasks: 0,
    statusCounts: emptyStatusCounts,
    activePriorityCounts: { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 },
  },
};

const trendFor = (days: number) => ({
  role: "ADMIN",
  context: { performanceWindow: "ALL_TIME", asOf: AS_OF },
  days,
  completionTrend: Array.from({ length: days }, (_, index) => ({
    date: `2026-11-${String((index % 28) + 1).padStart(2, "0")}`,
    completedTasks: index % 6,
  })),
});

const installFetch = (
  options: {
    team?: "ok" | "empty" | "error" | "pending";
    members?: "ok" | "empty" | "error";
    trend?: "ok" | "error";
    workspace?: "ok" | "empty" | "error";
  } = {},
) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input));
    const { pathname, searchParams } = url;

    if (pathname === "/api/v1/performance/teams/team-1/members") {
      if (options.members === "error") return jsonResponse({ message: "boom" }, 500);
      const empty = options.members === "empty";
      return jsonResponse(empty ? { ...members, data: [] } : members);
    }
    if (pathname === "/api/v1/performance/teams/team-1") {
      if (options.team === "pending") return new Promise<Response>(() => {});
      if (options.team === "error") return jsonResponse({ message: "boom" }, 500);
      return jsonResponse(options.team === "empty" ? emptyPerformance : teamPerformance);
    }
    if (pathname === "/api/v1/dashboard/trends") {
      if (options.trend === "error") return jsonResponse({ message: "boom" }, 500);
      return jsonResponse(trendFor(Number(searchParams.get("days") ?? 30)));
    }
    if (pathname === "/api/v1/kpi/workspace") {
      if (options.workspace === "error") return jsonResponse({ message: "boom" }, 500);
      return jsonResponse(options.workspace === "empty" ? emptyWorkspace : workspace);
    }
    if (pathname === "/api/v1/exports/performance/teams/team-1") {
      return new Response("workbook", { status: 200 });
    }
    return jsonResponse({ data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } });
  });

describe("TeamKpiDashboard", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("renders the Team band and all five panels from authorised Team reads", async () => {
    const fetchMock = installFetch();

    render(<TeamKpiDashboard teamId="team-1" />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Team KPI & Performance" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Operations").length).toBeGreaterThan(0);
    expect(screen.getByText("Admin Priya Mehta")).toBeInTheDocument();
    expect(screen.getAllByText("3 members").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("2 active")).toBeInTheDocument();

    const achievement = document.querySelector("[data-kpi-stat='achievement']");
    const completed = document.querySelector("[data-kpi-stat='completed']");
    const onTime = document.querySelector("[data-kpi-stat='onTime']");
    const overdue = document.querySelector("[data-kpi-stat='overdue']");
    expect(achievement?.textContent).toContain("86%");
    expect(achievement?.textContent).toContain("All Time");
    expect(completed?.textContent).toContain("178");
    expect(completed?.textContent).toContain("/ 206");
    expect(onTime?.textContent).toContain("84%");
    expect(overdue?.textContent).toContain("/ 28 active");

    await waitFor(() => expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5));
    expect(screen.getByText("Task Completion")).toBeInTheDocument();
    expect(screen.getByText("Revision Rate")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Objectives & Targets" })).toBeInTheDocument();
    expect(screen.getByText("Completed Tasks")).toBeInTheDocument();
    expect(screen.getByText("Clear the Q4 compliance backlog")).toBeInTheDocument();

    await waitFor(() => expect(document.querySelectorAll("[data-team-member]")).toHaveLength(3));

    const urls = fetchMock.mock.calls.map(([input]) => new URL(String(input)));
    expect(urls.some((url) => url.pathname === "/api/v1/performance/members")).toBe(false);
    expect(urls.map((url) => url.pathname)).toEqual(
      expect.arrayContaining([
        "/api/v1/performance/teams/team-1",
        "/api/v1/performance/teams/team-1/members",
        "/api/v1/dashboard/trends",
        "/api/v1/kpi/workspace",
      ]),
    );
    // Team scope is requested explicitly; the server still enforces it.
    const trendCall = urls.find((url) => url.pathname === "/api/v1/dashboard/trends");
    expect(trendCall?.searchParams.get("teamId")).toBe("team-1");
    const workspaceCall = urls.find((url) => url.pathname === "/api/v1/kpi/workspace");
    expect(workspaceCall?.searchParams.get("teamId")).toBe("team-1");
  });

  it("orders the complete membership by completed tasks", async () => {
    installFetch();

    render(<TeamKpiDashboard teamId="team-1" />);

    await waitFor(() => expect(document.querySelectorAll("[data-team-member]")).toHaveLength(3));
    const rows = [...document.querySelectorAll("[data-team-member]")];
    expect(rows.map((row) => row.getAttribute("data-team-member"))).toEqual(["m1", "m2", "m3"]);
  });

  it("keeps the whole structure and absence markers while the Team snapshot loads", async () => {
    installFetch({ team: "pending" });

    render(<TeamKpiDashboard teamId="team-1" />);

    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(document.querySelectorAll("[data-kpi-stat]")).toHaveLength(4);
    expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5);
    expect(document.querySelector("[data-kpi-stat='achievement']")?.textContent).toContain("—");
    expect(screen.getByText("Loading Team…")).toBeInTheDocument();
  });

  it("distinguishes a measured zero from an unmeasurable rate for an empty Team", async () => {
    installFetch({ team: "empty", members: "empty", workspace: "empty" });

    render(<TeamKpiDashboard teamId="team-1" />);

    // Wait for the band to leave the placeholder state before reading the cells.
    expect(await screen.findByText("Admin Priya Mehta")).toBeInTheDocument();

    const achievement = document.querySelector("[data-kpi-stat='achievement']");
    expect(achievement?.textContent).toContain("—");
    expect(within(achievement as HTMLElement).queryByText("0%")).toBeNull();
    expect(document.querySelector("[data-kpi-stat='completed']")?.textContent).toContain("0");

    expect(await screen.findByText("No tasks assigned to this Team yet.")).toBeInTheDocument();
    expect(await screen.findByText("No targets or objectives yet")).toBeInTheDocument();
    expect(await screen.findByText("No members yet")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5);
  });

  it("shows a retry for a failed Team snapshot without collapsing the layout", async () => {
    installFetch({ team: "error" });

    render(<TeamKpiDashboard teamId="team-1" />);

    await screen.findByText("Team summary unavailable");
    expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5);
    expect(screen.getAllByRole("button", { name: "Retry" }).length).toBeGreaterThan(0);
    expect(screen.getByText("Indicators are unavailable right now.")).toBeInTheDocument();
  });

  it("isolates a member read failure to its own panel", async () => {
    installFetch({ members: "error" });

    render(<TeamKpiDashboard teamId="team-1" />);

    expect(
      await screen.findByText("Member performance is unavailable right now."),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5);
    expect(screen.getByText("Task Completion")).toBeInTheDocument();
    expect(screen.getByText("Clear the Q4 compliance backlog")).toBeInTheDocument();
  });

  it("isolates a failed target read to its own panel", async () => {
    installFetch({ workspace: "error" });

    render(<TeamKpiDashboard teamId="team-1" />);

    expect(await screen.findByText("Targets are unavailable right now.")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5);
    await waitFor(() => expect(document.querySelectorAll("[data-team-member]")).toHaveLength(3));
  });

  it("re-requests the Team trend when the window changes", async () => {
    const fetchMock = installFetch();

    render(<TeamKpiDashboard teamId="team-1" />);
    await screen.findByRole("heading", { level: 1 });

    const trendCalls = () =>
      fetchMock.mock.calls
        .map(([input]) => new URL(String(input)))
        .filter((url) => url.pathname === "/api/v1/dashboard/trends")
        .map((url) => [url.searchParams.get("days"), url.searchParams.get("teamId")]);

    await waitFor(() => expect(trendCalls()).toContainEqual(["30", "team-1"]));

    fireEvent.click(screen.getByRole("button", { name: "90 Days" }));

    await waitFor(() => expect(trendCalls()).toContainEqual(["90", "team-1"]));
  });

  it("exports the authorised Team performance workbook", async () => {
    const fetchMock = installFetch();

    render(<TeamKpiDashboard teamId="team-1" />);
    await screen.findByRole("heading", { level: 1 });

    fireEvent.click(screen.getByRole("button", { name: "Export Report" }));

    await waitFor(() => expect(mocks.download).toHaveBeenCalledOnce());
    const exportUrl = fetchMock.mock.calls
      .map(([input]) => new URL(String(input)))
      .find((url) => url.pathname === "/api/v1/exports/performance/teams/team-1");

    expect(exportUrl?.searchParams.get("format")).toBe("xlsx");
  });
});
