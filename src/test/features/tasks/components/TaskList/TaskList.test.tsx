import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TaskList } from "@/features/tasks/components/TaskList";
import { dashboardApi } from "@/features/dashboard/api/dashboard.api";
import type {
  DashboardOverviewResponse,
  SuperAdminDashboardWorkload,
} from "@/features/dashboard/types/dashboard.types";
import { TaskOperationalInsights } from "@/features/tasks/components/TaskList/TaskWorkspaceInsights";
import type { Task, TaskListQuery } from "@/features/tasks/types/task.types";
import { OperixApiError } from "@/lib/api";
import type { OperixViewer } from "@/types/auth";
import { selectGlideOption } from "@/test/support/ui/glide-select";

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
const mockList = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    data: [],
    meta: { page: 1, limit: 100, total: 0, totalPages: 0 },
  }),
);
vi.mock("@/features/tasks/api/task.api", () => ({
  taskApi: {
    list: (query: TaskListQuery, options?: { signal?: AbortSignal }) => mockList(query, options),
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
  meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
  limit: 10,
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
  setLimit: vi.fn(),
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
    expect(rail.getByText("Upcoming tasks in Dashboard scope")).toBeInTheDocument();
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
    expect(within(rail).getByText("No upcoming deadlines.")).toBeInTheDocument();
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
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      limit: 10,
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
      setLimit: vi.fn(),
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
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      limit: 10,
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
      setLimit: vi.fn(),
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
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      limit: 10,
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
      setLimit: vi.fn(),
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
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      limit: 10,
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
      setLimit: vi.fn(),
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

describe("TaskList pagination", () => {
  const pageTasks = (count: number) =>
    Array.from({ length: count }, (_, index) =>
      makeTask(`task-${index + 1}`, `Task ${String(index + 1).padStart(2, "0")}`),
    );

  afterEach(() => {
    mockList.mockReset();
    mockList.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 100, total: 0, totalPages: 0 },
    });
  });

  it("renders the default page summary, numbered pages and boundary controls", () => {
    const setPage = vi.fn();
    const setLimit = vi.fn();
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: pageTasks(10),
      meta: { page: 2, limit: 10, total: 48, totalPages: 5 },
      limit: 10,
      setPage,
      setLimit,
    });

    render(<TaskList />);

    expect(screen.getByText("Showing 11–20 of 48 tasks")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("button", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("button", { name: "Previous page" })).toBeEnabled();
    expect(within(nav).getByRole("button", { name: "Next page" })).toBeEnabled();
    expect(within(nav).getAllByRole("button", { name: /^Page \d+$/ })).toHaveLength(5);

    fireEvent.click(within(nav).getByRole("button", { name: "Previous page" }));
    fireEvent.click(within(nav).getByRole("button", { name: "Next page" }));
    fireEvent.click(within(nav).getByRole("button", { name: "Page 5" }));
    expect(setPage).toHaveBeenNthCalledWith(1, 1);
    expect(setPage).toHaveBeenNthCalledWith(2, 3);
    expect(setPage).toHaveBeenNthCalledWith(3, 5);
  });

  it("disables boundary controls on the first and last pages", () => {
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: pageTasks(8),
      meta: { page: 1, limit: 10, total: 8, totalPages: 1 },
    });

    const { unmount } = render(<TaskList />);
    expect(screen.getByText("Showing 1–8 of 8 tasks")).toBeInTheDocument();
    let nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Next page" })).toBeDisabled();
    unmount();

    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: pageTasks(10),
      meta: { page: 5, limit: 10, total: 48, totalPages: 5 },
    });
    render(<TaskList />);
    nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(screen.getByText("Showing 41–48 of 48 tasks")).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Previous page" })).toBeEnabled();
    expect(within(nav).getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Page 5" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("renders empty and zero-result pagination states", () => {
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });

    render(<TaskList />);

    expect(screen.getByText("No Tasks found")).toBeInTheDocument();
    expect(screen.getByText("Showing 0–0 of 0 tasks")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(within(nav).queryAllByRole("button", { name: /^Page \d+$/ })).toHaveLength(0);
  });

  it("renders exactly one full page of ten tasks with disabled navigation", () => {
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: pageTasks(10),
      meta: { page: 1, limit: 10, total: 10, totalPages: 1 },
    });

    render(<TaskList />);

    expect(screen.getByText("Showing 1–10 of 10 tasks")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Page 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("uses a compact numbered range with ellipses for large result sets", () => {
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: pageTasks(10),
      meta: { page: 6, limit: 10, total: 120, totalPages: 12 },
    });

    render(<TaskList />);

    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("button", { name: "Page 1" })).toBeInTheDocument();
    expect(within(nav).queryByRole("button", { name: "Page 3" })).not.toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Page 5" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Page 6" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("button", { name: "Page 7" })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Page 12" })).toBeInTheDocument();
    expect(within(nav).getAllByText("…")).toHaveLength(2);
  });

  it("changes page size through the labelled control", () => {
    const setLimit = vi.fn();
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: pageTasks(10),
      meta: { page: 1, limit: 10, total: 48, totalPages: 5 },
      limit: 10,
      setLimit,
    });

    render(<TaskList />);

    selectGlideOption(screen.getByRole("combobox", { name: "Tasks per page" }), "20");
    expect(setLimit).toHaveBeenCalledWith(20);
    selectGlideOption(screen.getByRole("combobox", { name: "Tasks per page" }), "50");
    expect(setLimit).toHaveBeenCalledWith(50);
  });

  it("shows a loading state before data and keeps the footer disabled during page loads", () => {
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: [],
      loading: true,
      meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
    });

    const { unmount } = render(<TaskList />);
    expect(screen.getByText("Loading Tasks...")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
    unmount();

    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: pageTasks(10),
      loading: true,
      meta: { page: 2, limit: 10, total: 48, totalPages: 5 },
    });
    render(<TaskList />);
    expect(screen.getByTestId("task-table")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(within(nav).getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(within(nav).getByRole("button", { name: "Page 2" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Tasks per page" })).toBeDisabled();
  });

  it("keeps dashboard KPI totals independent from the visible task page", async () => {
    vi.mocked(dashboardApi.getOverview).mockResolvedValueOnce({
      role: "MEMBER",
      kpis: {
        myTotalTasks: 142,
        myCompletedTasks: 94,
        myOverdueTasks: 16,
      },
      taskStatusCounts: { IN_PROGRESS: 32 },
    } as unknown as DashboardOverviewResponse);
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: pageTasks(10),
      meta: { page: 2, limit: 10, total: 48, totalPages: 5 },
    });

    render(<TaskList />);

    await screen.findByText("142");
    const band = within(screen.getByRole("region", { name: "Task overview" }));
    expect(band.getByText("142")).toBeInTheDocument();
    expect(band.getByText("94")).toBeInTheDocument();
    expect(band.getByText("32")).toBeInTheDocument();
    expect(band.getByText("16")).toBeInTheDocument();
  });

  it("fetches Upcoming Deadlines independently from the visible page", async () => {
    const upcoming = {
      ...makeTask("upcoming-1", "Upcoming Deadline Task"),
      dueAt: "2099-01-01T09:00:00.000Z",
    };
    mockList.mockResolvedValueOnce({
      data: [upcoming],
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });
    mockUseAuth.mockReturnValue({ viewer: makeViewer("MEMBER") });
    mockUseTasks.mockReturnValue({
      ...defaultTaskHookState,
      tasks: [
        {
          ...makeTask("page-1", "Visible Page Task"),
          dueAt: "2099-02-01T09:00:00.000Z",
        },
      ],
      meta: { page: 2, limit: 10, total: 48, totalPages: 5 },
    });

    render(<TaskList />);

    const rail = screen.getByRole("complementary", { name: "Task insights" });
    expect(
      await within(rail).findByRole("link", { name: "Upcoming Deadline Task" }),
    ).toHaveAttribute("href", "/tasks/upcoming-1");
    expect(within(rail).queryByRole("link", { name: "Visible Page Task" })).not.toBeInTheDocument();
    expect(mockList).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        limit: 100,
        sort: "DUE_AT_ASC",
        upcoming: true,
      }),
      expect.anything(),
    );
  });
});
