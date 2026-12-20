import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemberKpiDashboard } from "@/features/performance/components/MemberKpiDashboard/MemberKpiDashboard";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  download: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/files/utils/browser-download", () => ({
  triggerBrowserDownload: mocks.download,
}));

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const AS_OF = "2026-12-09T10:00:00.000Z";

const perf = {
  totalTasks: 102,
  eligibleTasks: 102,
  completedTasks: 94,
  cancelledTasks: 0,
  completionRate: 92.16,
  onTimeCompleted: 91,
  lateCompleted: 4,
  completedWithDeadline: 95,
  completedWithoutDeadline: 7,
  onTimeRate: 95.79,
  revisionCount: 2,
  tasksWithRevision: 2,
  averageCompletionMinutes: 2304,
  completionTimeSampleCount: 94,
};

const workload = {
  activeTasks: 12,
  overdueTasks: 1,
  statusCounts: {
    PENDING: 2,
    ASSIGNED: 1,
    IN_PROGRESS: 3,
    SUBMITTED: 1,
    UNDER_REVIEW: 2,
    COMPLETED: 94,
    REVISION_REQUIRED: 1,
    RESUBMITTED: 1,
    CANCELLED: 2,
  },
  activePriorityCounts: { LOW: 3, MEDIUM: 5, HIGH: 3, URGENT: 1 },
};

const memberDetail = {
  member: {
    id: "member-1",
    name: "Arnab Dey",
    employeeId: "EMP-0142",
    designation: "Software Developer",
    status: "ACTIVE" as const,
    teamId: "team-1",
    teamName: "Operations",
  },
  performance: perf,
  workload,
  metricContext: { performanceWindow: "ALL_TIME" as const, asOf: AS_OF },
};

const emptyDetail = {
  ...memberDetail,
  performance: {
    ...perf,
    totalTasks: 0,
    eligibleTasks: 0,
    completedTasks: 0,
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
    statusCounts: Object.fromEntries(
      Object.keys(workload.statusCounts).map((key) => [key, 0]),
    ) as typeof workload.statusCounts,
    activePriorityCounts: { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 },
  },
};

const trendFor = (days: number) => ({
  role: "MEMBER",
  context: { performanceWindow: "ALL_TIME", asOf: AS_OF },
  days,
  completionTrend: Array.from({ length: days }, (_, index) => ({
    date: `2026-11-${String((index % 28) + 1).padStart(2, "0")}`,
    completedTasks: index % 7,
  })),
});

const activities = {
  data: [
    {
      id: "activity-1",
      actorId: "member-1",
      action: "TASK_COMPLETED",
      entityType: "TASK",
      entityId: "task-1",
      metadata: null,
      createdAt: "2026-12-09T08:00:00.000Z",
      actor: { id: "member-1", name: "Arnab Dey" },
    },
  ],
  meta: { page: 1, limit: 4, total: 1, totalPages: 1 },
};

const emptyActivities = {
  data: [],
  meta: { page: 1, limit: 4, total: 0, totalPages: 0 },
};

const viewer = {
  userId: "member-1",
  role: "MEMBER",
  status: "ACTIVE",
  scope: { type: "MEMBER", teamId: "team-1" },
} as const;

const installFetch = (
  options: {
    member?: "ok" | "empty" | "error" | "pending";
    activitiesError?: boolean;
    emptyActivities?: boolean;
  } = {},
) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input));
    const { pathname, searchParams } = url;

    if (pathname === "/api/v1/performance/members/member-1") {
      if (options.member === "pending") return new Promise<Response>(() => {});
      if (options.member === "error") return jsonResponse({ message: "boom" }, 500);
      return jsonResponse(options.member === "empty" ? emptyDetail : memberDetail);
    }
    if (pathname === "/api/v1/dashboard/trends") {
      return jsonResponse(trendFor(Number(searchParams.get("days") ?? 30)));
    }
    if (pathname === "/api/v1/activities") {
      if (options.activitiesError) return jsonResponse({ message: "boom" }, 500);
      return jsonResponse(options.emptyActivities ? emptyActivities : activities);
    }
    if (pathname === "/api/v1/exports/dashboard/trends") {
      return new Response("workbook", { status: 200 });
    }
    return jsonResponse({ data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } });
  });

describe("MemberKpiDashboard", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("renders the personal band and all five panels from the member's own snapshot", async () => {
    mocks.useAuth.mockReturnValue({ hydrationStatus: "AUTHENTICATED", viewer });
    const fetchMock = installFetch();

    render(<MemberKpiDashboard memberId="member-1" />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "My KPI & Performance" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Arnab Dey")).toBeInTheDocument();
    expect(screen.getByText("Software Developer | EMP-0142")).toBeInTheDocument();
    expect(screen.getByText("Operations")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();

    const achievement = document.querySelector("[data-kpi-stat='achievement']");
    const completed = document.querySelector("[data-kpi-stat='completed']");
    const onTime = document.querySelector("[data-kpi-stat='onTime']");
    const overdue = document.querySelector("[data-kpi-stat='overdue']");
    expect(achievement?.textContent).toContain("92%");
    expect(achievement?.textContent).toContain("All Time");
    expect(completed?.textContent).toContain("94");
    expect(completed?.textContent).toContain("/ 102");
    expect(onTime?.textContent).toContain("96%");
    expect(overdue?.textContent).toContain("/ 12 active");

    await waitFor(() => expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5));
    expect(screen.getByText("Task Completion")).toBeInTheDocument();
    expect(screen.getByText("Revision Rate")).toBeInTheDocument();
    expect(screen.getByText("Overdue Share")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Recent Activity" })).toBeInTheDocument();

    const urls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(urls.some((url) => new URL(url).pathname === "/api/v1/performance/members")).toBe(false);
    expect(urls).toContain("http://localhost:5000/api/v1/performance/members/member-1");
  });

  it("keeps the whole structure and shows absence markers while the snapshot loads", async () => {
    mocks.useAuth.mockReturnValue({ hydrationStatus: "AUTHENTICATED", viewer });
    installFetch({ member: "pending" });

    render(<MemberKpiDashboard memberId="member-1" />);

    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(document.querySelectorAll("[data-kpi-stat]")).toHaveLength(4);
    expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5);
    expect(document.querySelector("[data-kpi-stat='achievement']")?.textContent).toContain("—");
    expect(screen.getByText("Loading profile…")).toBeInTheDocument();
  });

  it("renders an absence marker instead of a zero for an unmeasurable rate", async () => {
    mocks.useAuth.mockReturnValue({ hydrationStatus: "AUTHENTICATED", viewer });
    installFetch({ member: "empty", emptyActivities: true });

    render(<MemberKpiDashboard memberId="member-1" />);

    await screen.findByRole("heading", { level: 1, name: "My KPI & Performance" });
    const achievement = await waitFor(() => {
      const cell = document.querySelector("[data-kpi-stat='achievement']");
      if (!cell || !cell.textContent?.includes("—")) throw new Error("not ready");
      return cell;
    });

    expect(within(achievement as HTMLElement).queryByText("0%")).toBeNull();
    expect(screen.getByText("No active tasks")).toBeInTheDocument();
    expect(screen.getByText("No activity yet")).toBeInTheDocument();
    expect(screen.getByText("No tasks assigned yet.")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5);
  });

  it("shows a retry for a failed snapshot without collapsing the layout", async () => {
    mocks.useAuth.mockReturnValue({ hydrationStatus: "AUTHENTICATED", viewer });
    installFetch({ member: "error" });

    render(<MemberKpiDashboard memberId="member-1" />);

    await screen.findByText("Profile unavailable");
    expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5);
    expect(screen.getAllByRole("button", { name: "Retry" }).length).toBeGreaterThan(0);
    expect(screen.getByText("Indicators are unavailable right now.")).toBeInTheDocument();
  });

  it("re-requests the trend when the window changes", async () => {
    mocks.useAuth.mockReturnValue({ hydrationStatus: "AUTHENTICATED", viewer });
    const fetchMock = installFetch();

    render(<MemberKpiDashboard memberId="member-1" />);
    await screen.findByRole("heading", { level: 1 });

    const trendCalls = () =>
      fetchMock.mock.calls
        .map(([input]) => new URL(String(input)))
        .filter((url) => url.pathname === "/api/v1/dashboard/trends")
        .map((url) => url.searchParams.get("days"));

    await waitFor(() => expect(trendCalls()).toContain("30"));

    selectGlideOption(screen.getByRole("combobox", { name: "Trend window" }), "Last 90 Days");

    await waitFor(() => expect(trendCalls()).toContain("90"));
  });

  it("exports the trend workbook for the selected window", async () => {
    mocks.useAuth.mockReturnValue({ hydrationStatus: "AUTHENTICATED", viewer });
    const fetchMock = installFetch();

    render(<MemberKpiDashboard memberId="member-1" />);
    await screen.findByRole("heading", { level: 1 });

    fireEvent.click(screen.getByRole("button", { name: "Export Report" }));

    await waitFor(() => expect(mocks.download).toHaveBeenCalledOnce());
    const exportUrl = fetchMock.mock.calls
      .map(([input]) => new URL(String(input)))
      .find((url) => url.pathname === "/api/v1/exports/dashboard/trends");

    expect(exportUrl?.searchParams.get("format")).toBe("xlsx");
    expect(exportUrl?.searchParams.get("days")).toBe("30");
  });

  it("keeps the activity panel when the feed fails", async () => {
    mocks.useAuth.mockReturnValue({ hydrationStatus: "AUTHENTICATED", viewer });
    installFetch({ activitiesError: true });

    render(<MemberKpiDashboard memberId="member-1" />);
    await screen.findByRole("heading", { level: 1 });

    expect(await screen.findByText("Activity is unavailable right now.")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-kpi-panel]")).toHaveLength(5);
  });
});
