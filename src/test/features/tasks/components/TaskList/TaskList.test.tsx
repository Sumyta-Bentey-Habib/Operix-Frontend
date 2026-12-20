import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TaskList } from "@/features/tasks/components/TaskList";
import { dashboardApi } from "@/features/dashboard/api/dashboard.api";
import type {
  DashboardOverviewResponse,
  SuperAdminDashboardWorkload,
} from "@/features/dashboard/types/dashboard.types";
import { TaskOperationalInsights } from "@/features/tasks/components/TaskList/TaskWorkspaceInsights";
import type { Task } from "@/features/tasks/types/task.types";
import { OperixApiError } from "@/lib/api";
import type { OperixViewer } from "@/types/auth";

vi.mock("@/features/dashboard/api/dashboard.api", () => ({
  dashboardApi: {
    getOverview: vi.fn().mockRejectedValue(new Error("Unavailable fixture")),
    getWorkload: vi.fn().mockRejectedValue(new Error("Unavailable fixture")),
  },
}));

const mockUseAuth = vi.fn();
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockSearchParams = vi.hoisted(() => ({ current: new URLSearchParams() }));
const mockRouter = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams.current,
  useRouter: () => mockRouter,
}));

const mockUseTasks = vi.fn();
vi.mock("@/features/tasks/hooks/use-tasks", () => ({
  useTasks: (viewer: OperixViewer | null) => mockUseTasks(viewer),
}));

const mockClaim = vi.fn();
vi.mock("@/features/tasks/api/task.api", () => ({
  taskApi: {
    claim: (taskId: string) => mockClaim(taskId),
    assign: vi.fn(),
    start: vi.fn(),
  },
}));

vi.mock("@/features/tasks/components/TaskFilters", () => ({
  TaskFilters: () => <div data-testid="task-filters" />,
}));

vi.mock("@/features/tasks/components/TaskTable", () => ({
  TaskTable: ({
    tasks,
    onClaim,
    emptyState,
  }: {
    tasks: Task[];
    onClaim?: (task: Task) => void;
    emptyState: { title: string; message: string };
  }) => (
    <div data-testid="task-table">
      {tasks.length === 0 && (
        <>
          <h2>{emptyState.title}</h2>
          <p>{emptyState.message}</p>
        </>
      )}
      {tasks.map((task) => (
        <button key={task.id} type="button" onClick={() => onClaim?.(task)}>
          Claim {task.title}
        </button>
      ))}
    </div>
  ),
}));

const makeViewer = (role: "SUPER_ADMIN" | "ADMIN" | "MEMBER"): OperixViewer => ({
  userId: "user-1",
  role,
  status: "ACTIVE",
  scope: role === "SUPER_ADMIN" ? { type: "GLOBAL" } : { type: "ADMIN", teamIds: ["team-1"] },
});

const makeTask = (id: string, title: string): Task =>
  ({
    id,
    title,
    referenceCode: `TASK-${id}`,
    priority: "MEDIUM",
    status: "PENDING",
    scope: "GLOBAL",
    completionMode: "DIRECT",
    allowSelfClaim: true,
    recurrence: null,
    responsible: null,
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
    isOverdue: false,
  }) as Task;

const defaultTaskHookState = {
  tasks: [],
  meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
  filters: {
    status: "ALL",
    priority: "ALL",
    teamId: "",
    responsibleUserId: "",
    overdue: "ALL",
    q: "",
    sort: "CREATED_AT_DESC",
  },
  view: "MY",
  defaultView: "MY",
  loading: false,
  error: null,
  setPage: vi.fn(),
  applyFilters: vi.fn(),
  clearFilters: vi.fn(),
  refresh: vi.fn(),
};

describe("TaskList", () => {
  it("does not request organization workload for a Member", async () => {
    vi.mocked(dashboardApi.getWorkload).mockClear();
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue(defaultTaskHookState);
    render(<TaskList />);
    await screen.findByText("Completion rate unavailable.");
    expect(dashboardApi.getWorkload).not.toHaveBeenCalled();
    expect(mockClaim).not.toHaveBeenCalled();
  });

  it("renders Create Task button for SUPER_ADMIN", () => {
    const viewer = makeViewer("SUPER_ADMIN");
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue(defaultTaskHookState);

    render(<TaskList />);

    const createLink = screen.getByRole("link", { name: "Create Task" });
    expect(createLink).toBeInTheDocument();
    expect(createLink).toHaveAttribute("href", "/tasks/new");
  });

  it("renders Create Task button for ADMIN", () => {
    const viewer = makeViewer("ADMIN");
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue(defaultTaskHookState);

    render(<TaskList />);

    const createLink = screen.getByRole("link", { name: "Create Task" });
    expect(createLink).toBeInTheDocument();
    expect(createLink).toHaveAttribute("href", "/tasks/new");
  });

  it("does not render Create Task button for MEMBER", () => {
    const viewer = makeViewer("MEMBER");
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue(defaultTaskHookState);

    render(<TaskList />);

    expect(screen.queryByRole("link", { name: "Create Task" })).not.toBeInTheDocument();
  });

  it("uses view-specific empty copy", () => {
    const viewer = makeViewer("MEMBER");
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue({ ...defaultTaskHookState, view: "AVAILABLE" });

    render(<TaskList />);

    expect(screen.getByText("No available Global or Team Tasks right now.")).toBeInTheDocument();
  });

  it("uses the assigned empty copy for My Tasks", () => {
    const viewer = makeViewer("MEMBER");
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue({ ...defaultTaskHookState, view: "MY" });

    render(<TaskList />);

    expect(screen.getByText("You have no assigned Tasks.")).toBeInTheDocument();
  });

  it("refreshes and shows a privacy-safe message on a claim conflict", async () => {
    const viewer = makeViewer("MEMBER");
    const refresh = vi.fn();
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: [makeTask("task-1", "Global fridge check")],
      view: "AVAILABLE",
      refresh,
    });
    mockClaim.mockRejectedValueOnce(
      new OperixApiError("conflict", {
        status: 409,
        code: "TASK_CLAIM_CONFLICT",
      }),
    );

    render(<TaskList />);
    fireEvent.click(screen.getByRole("button", { name: "Claim Global fridge check" }));

    await waitFor(() => {
      expect(
        screen.getByText("This task has already been claimed or assigned by someone else."),
      ).toBeInTheDocument();
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This task has already been claimed or assigned by someone else.",
    );
  });

  it("ignores a second claim while the first is still pending", async () => {
    const viewer = makeViewer("MEMBER");
    let resolveClaim: (() => void) | undefined;
    mockClaim.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveClaim = resolve;
        }),
    );
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: [makeTask("task-1", "Global fridge check")],
      view: "AVAILABLE",
      refresh: vi.fn(),
    });

    render(<TaskList />);
    const claimButton = screen.getByRole("button", {
      name: "Claim Global fridge check",
    });
    fireEvent.click(claimButton);
    fireEvent.click(claimButton);

    expect(mockClaim).toHaveBeenCalledTimes(1);

    resolveClaim?.();
    await waitFor(() => {
      expect(mockClaim).toHaveBeenCalledTimes(1);
    });
  });

  it("announces a successful claim politely", async () => {
    const viewer = makeViewer("MEMBER");
    const refresh = vi.fn();
    mockClaim.mockResolvedValueOnce(undefined);
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: [makeTask("task-1", "Global fridge check")],
      view: "AVAILABLE",
      refresh,
    });

    render(<TaskList />);
    fireEvent.click(screen.getByRole("button", { name: "Claim Global fridge check" }));

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Task claimed. It now appears in My Tasks.",
      );
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe("Task Operational Insights", () => {
  const overview = (completionRate: number | null, overdueTasks: number) =>
    ({ role: "SUPER_ADMIN", kpis: { completionRate, overdueTasks } }) as DashboardOverviewResponse;
  const workload = (byTeam: SuperAdminDashboardWorkload["byTeam"]) =>
    ({ role: "SUPER_ADMIN", byTeam }) as SuperAdminDashboardWorkload;

  it("renders sorted page deadlines and accurate scoped chart and health values", () => {
    const late = { ...makeTask("late", "Later"), dueAt: "2100-01-02T12:00:00Z" };
    const early = { ...makeTask("early", "Earlier"), dueAt: "2100-01-01T12:00:00Z" };
    render(
      <TaskOperationalInsights
        tasks={[late, early, { ...early, id: "done", title: "Finished", status: "COMPLETED" }]}
        overview={overview(84, 2)}
        workload={workload([
          {
            teamId: "a",
            teamName: "Operations",
            adminId: "admin",
            activeTasks: 3,
            overdueTasks: 0,
          },
          { teamId: "b", teamName: "Inventory", adminId: "admin", activeTasks: 1, overdueTasks: 0 },
        ])}
        loading={false}
        failed={false}
      />,
    );
    const rail = within(screen.getByRole("complementary", { name: "Task insights" }));
    expect(rail.getAllByRole("heading").map((heading) => heading.textContent?.trim())).toEqual([
      "Upcoming Deadlines",
      "Workload Distribution",
      "Task Health",
    ]);
    expect(rail.getByText("Tasks on this page")).toBeInTheDocument();
    expect(rail.getAllByRole("link").map((link) => link.textContent)).toEqual(["Earlier", "Later"]);
    expect(rail.queryByText("Finished")).not.toBeInTheDocument();
    const chart = rail.getByRole("figure", { name: "Team workload distribution" });
    // UI-LAYOUT-G1: the segment count is still the measurable Team count; the
    // shared ring draws each segment as a rounded arc instead of a dash circle.
    expect(
      chart.querySelectorAll("[data-distribution-ring] path[stroke-linecap='round']"),
    ).toHaveLength(2);
    for (const value of ["4", "75.0%", "25.0%"]) {
      expect(within(chart).getByText(value, { exact: true })).toBeInTheDocument();
    }
    expect(rail.getByText("84%")).toBeInTheDocument();
    expect(rail.getByText("Overdue").nextElementSibling).toHaveTextContent(/^2$/);
    expect(rail.getAllByText("Not measured")).toHaveLength(2);
  });

  it("keeps the neutral ring and meter when authorized totals are genuinely zero", () => {
    render(
      <TaskOperationalInsights
        tasks={[]}
        overview={overview(null, 0)}
        workload={workload([])}
        loading={false}
        failed={false}
      />,
    );
    const rail = screen.getByRole("complementary", { name: "Task insights" });
    const chart = within(rail).getByRole("figure", { name: "Team workload distribution" });
    expect(within(chart).getByText("0")).toBeInTheDocument();
    expect(chart.querySelectorAll("circle")).toHaveLength(1);
    expect(within(chart).queryByRole("list")).not.toBeInTheDocument();
    expect(within(rail).getByText("No upcoming deadlines on this page.")).toBeInTheDocument();
    expect(within(rail).getByText("Completion rate unavailable.")).toBeInTheDocument();
    expect(within(rail).getByText("Overdue").nextElementSibling).toHaveTextContent(/^0$/);
    expect(rail.querySelector("svg[viewBox='0 0 100 5'] rect")).toBeNull();
  });

  it("shows unavailable data without claiming zero or showing synthetic slices", () => {
    render(
      <TaskOperationalInsights tasks={[]} overview={null} workload={null} loading={false} failed />,
    );
    const chart = screen.getByRole("figure", { name: "Team workload distribution" });
    expect(
      within(chart).getByText("Team breakdown is not available in this view."),
    ).toBeInTheDocument();
    expect(within(chart).queryByText("0")).not.toBeInTheDocument();
    expect(chart.querySelectorAll("circle")).toHaveLength(1);
    expect(screen.getByText("Deadlines unavailable.")).toBeInTheDocument();
    expect(screen.getByText("Overdue").nextElementSibling).toHaveTextContent("Unavailable");
  });
});

describe("TaskList release confirmation", () => {
  const viewer: OperixViewer = {
    userId: "user-1",
    role: "MEMBER",
    status: "ACTIVE",
    scope: { type: "MEMBER", teamId: "team-1" },
  };

  afterEach(() => {
    mockSearchParams.current = new URLSearchParams();
    mockRouter.replace.mockClear();
  });

  it("announces a completed release coming from the detail page", () => {
    mockSearchParams.current = new URLSearchParams("released=1");
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue({
      tasks: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      filters: {
        status: "ALL",
        priority: "ALL",
        scope: "ALL",
        teamId: "",
        responsibleUserId: "",
        overdue: "ALL",
        q: "",
        sort: "CREATED_AT_DESC",
        view: "MY",
      },
      view: "MY",
      loading: false,
      error: null,
      setPage: vi.fn(),
      applyFilters: vi.fn(),
      clearFilters: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskList />);

    expect(screen.getByText("Task released. It is no longer assigned to you.")).toBeInTheDocument();
  });

  it("consumes the release marker so the announcement cannot repeat", () => {
    mockSearchParams.current = new URLSearchParams("released=1");
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue({
      tasks: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      filters: {
        status: "ALL",
        priority: "ALL",
        scope: "ALL",
        teamId: "",
        responsibleUserId: "",
        overdue: "ALL",
        q: "",
        sort: "CREATED_AT_DESC",
        view: "MY",
      },
      view: "MY",
      loading: false,
      error: null,
      setPage: vi.fn(),
      applyFilters: vi.fn(),
      clearFilters: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskList />);

    expect(mockRouter.replace).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).toHaveBeenCalledWith("/tasks");
    // The announcement is still shown once, from the initial render.
    expect(screen.getByText("Task released. It is no longer assigned to you.")).toBeInTheDocument();
  });

  it("does not rewrite the URL without the release marker", () => {
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue({
      tasks: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      filters: {
        status: "ALL",
        priority: "ALL",
        scope: "ALL",
        teamId: "",
        responsibleUserId: "",
        overdue: "ALL",
        q: "",
        sort: "CREATED_AT_DESC",
        view: "MY",
      },
      view: "MY",
      loading: false,
      error: null,
      setPage: vi.fn(),
      applyFilters: vi.fn(),
      clearFilters: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskList />);

    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("stays silent without the release marker", () => {
    mockUseAuth.mockReturnValue({ viewer });
    mockUseTasks.mockReturnValue({
      tasks: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      filters: {
        status: "ALL",
        priority: "ALL",
        scope: "ALL",
        teamId: "",
        responsibleUserId: "",
        overdue: "ALL",
        q: "",
        sort: "CREATED_AT_DESC",
        view: "MY",
      },
      view: "MY",
      loading: false,
      error: null,
      setPage: vi.fn(),
      applyFilters: vi.fn(),
      clearFilters: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskList />);

    expect(
      screen.queryByText("Task released. It is no longer assigned to you."),
    ).not.toBeInTheDocument();
  });
});
