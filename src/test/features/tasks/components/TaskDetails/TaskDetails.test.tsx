import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TaskDetails } from "@/features/tasks/components/TaskDetails";
import type { Task } from "@/features/tasks/types/task.types";
import { OperixApiError } from "@/lib/api";
import { formatDisplayDate } from "@/utils/date";
import { obfuscateId } from "@/utils/id-obfuscator";
import { TASK_CREATE_STRINGS, TASK_DETAILS_STRINGS } from "@/utils/task-strings";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useTask: vi.fn(),
  assign: vi.fn(),
  claim: vi.fn(),
  updateSelfClaim: vi.fn(),
  start: vi.fn(),
  release: vi.fn(),
  update: vi.fn(),
  complete: vi.fn(),
  rescheduleDistribution: vi.fn(),
  cancelDistribution: vi.fn(),
  cancel: vi.fn(),
  listCategories: vi.fn(),
  getRecurrence: vi.fn(),
  updateRecurrence: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/tasks/hooks/use-task", () => ({
  useTask: mocks.useTask,
}));

vi.mock("@/features/tasks/api/task.api", () => ({
  taskApi: {
    assign: mocks.assign,
    claim: mocks.claim,
    updateSelfClaim: mocks.updateSelfClaim,
    start: mocks.start,
    release: mocks.release,
    update: mocks.update,
    complete: mocks.complete,
    rescheduleDistribution: mocks.rescheduleDistribution,
    cancelDistribution: mocks.cancelDistribution,
    cancel: mocks.cancel,
    listCategories: mocks.listCategories,
    getRecurrence: mocks.getRecurrence,
    updateRecurrence: mocks.updateRecurrence,
  },
}));

vi.mock("@/features/submissions", () => ({
  TaskSubmissions: () => <div data-testid="submissions-workspace">Submissions Panel</div>,
}));

vi.mock("@/features/tasks/components/TaskAttachments", () => ({
  TaskAttachments: () => <div data-testid="attachments-workspace">Attachments Panel</div>,
}));

vi.mock("@/features/tasks/components/TaskHistory", () => ({
  TaskHistory: () => <div data-testid="history-workspace">History Panel</div>,
}));

const mockTask: Task = {
  id: "task-test-id",
  referenceCode: "TSK-00123",
  title: "Redesign Operation Matrix",
  description: "Comprehensive redesign of operations matrix workflow.",
  remarks: "Deliver before fiscal quarter end.",
  priority: "HIGH",
  status: "IN_PROGRESS",
  completionMode: "REVIEW_REQUIRED",
  isOverdue: false,
  dueAt: "2026-09-30T18:00:00.000Z",
  startedAt: "2026-09-01T10:00:00.000Z",
  completedAt: null,
  cancelledAt: null,
  teamId: "team-alpha-id",
  categoryId: "cat-engineering-id",
  createdById: "admin-super-id",
  owner: { id: "admin-1", name: "Admin One", role: "ADMIN" },
  responsible: { id: "member-1", name: "Member One", role: "MEMBER" },
  createdAt: "2026-09-01T09:00:00.000Z",
  updatedAt: "2026-09-05T12:00:00.000Z",
};

describe("TaskDetails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listCategories.mockResolvedValue([]);
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
  });

  it("renders loading state when task is loading", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "ADMIN", userId: "admin-1" } });
    mocks.useTask.mockReturnValue({
      task: null,
      loading: true,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);
    expect(screen.getByText(TASK_DETAILS_STRINGS.loading)).toBeInTheDocument();
  });

  it("renders error state when hook returns error", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "ADMIN", userId: "admin-1" } });
    mocks.useTask.mockReturnValue({
      task: null,
      loading: false,
      error: new Error("Server communication failure"),
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);
    expect(screen.getByText(/server communication failure/i)).toBeInTheDocument();
  });

  it("selects priority through GlideSelect in the edit dialog and submits it", async () => {
    const editableTask: Task = { ...mockTask, status: "PENDING", startedAt: null };
    mocks.useAuth.mockReturnValue({
      viewer: {
        role: "ADMIN",
        userId: "admin-1",
        scope: { type: "ADMIN", teamIds: ["team-alpha-id"] },
      },
    });
    mocks.useTask.mockReturnValue({
      task: editableTask,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn().mockResolvedValue(undefined),
    });
    mocks.update.mockResolvedValue({ ...editableTask, priority: "URGENT" });

    render(<TaskDetails taskId="task-test-id" />);
    fireEvent.click(screen.getByRole("button", { name: "Edit Task" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit Task" });
    expect(dialog.querySelector("select")).toBeNull();

    const priority = within(dialog).getByRole("combobox", { name: "Priority" });
    expect(priority).toHaveTextContent("High");
    selectGlideOption(priority, "Urgent");
    expect(screen.getByRole("dialog", { name: "Edit Task" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith(
        "task-test-id",
        expect.objectContaining({ priority: "URGENT" }),
      );
    });
  });

  it("renders task details, breadcrumbs, copy button, and metadata cards", async () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "ADMIN", userId: "admin-1" } });
    mocks.useTask.mockReturnValue({
      task: mockTask,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    // Breadcrumbs
    expect(screen.getByText(TASK_DETAILS_STRINGS.breadcrumbs.dashboard)).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.breadcrumbs.tasks)).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.navigation.backToTasks)).toBeInTheDocument();

    // Title
    expect(screen.getByText("Redesign Operation Matrix")).toBeInTheDocument();

    // Stepper header
    expect(screen.getByText(TASK_DETAILS_STRINGS.stepper.title)).toBeInTheDocument();

    // Overview & Remarks
    expect(screen.getByText(TASK_DETAILS_STRINGS.sections.overview)).toBeInTheDocument();
    expect(
      screen.getByText("Comprehensive redesign of operations matrix workflow."),
    ).toBeInTheDocument();
    expect(screen.getByText("Deliver before fiscal quarter end.")).toBeInTheDocument();

    // ADMIN on an active DIRECT/REVIEW task still starts with Submissions.
    expect(screen.getByTestId("submissions-workspace")).toBeInTheDocument();
  });

  it("switches workspace tabs between Submissions, Attachments, and Activity History", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "ADMIN", userId: "admin-1" } });
    mocks.useTask.mockReturnValue({
      task: mockTask,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    // Initially on Submissions
    expect(screen.getByTestId("submissions-workspace")).toBeInTheDocument();

    // Switch to Attachments
    const attachmentsTab = screen.getByRole("tab", {
      name: new RegExp(TASK_DETAILS_STRINGS.tabs.attachments, "i"),
    });
    fireEvent.click(attachmentsTab);
    expect(screen.getByTestId("attachments-workspace")).toBeInTheDocument();

    // Switch to History
    const historyTab = screen.getByRole("tab", {
      name: new RegExp(TASK_DETAILS_STRINGS.tabs.history, "i"),
    });
    fireEvent.click(historyTab);
    expect(screen.getByTestId("history-workspace")).toBeInTheDocument();
  });

  it("shows Assign Task button for ADMIN on PENDING task and opens dialog", () => {
    mocks.useAuth.mockReturnValue({
      viewer: {
        role: "ADMIN",
        userId: "admin-1",
        scope: { type: "ADMIN", teamIds: ["team-alpha-id"] },
      },
    });
    mocks.useTask.mockReturnValue({
      task: { ...mockTask, status: "PENDING", responsible: null },
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    const assignButton = screen.getByRole("button", {
      name: TASK_DETAILS_STRINGS.actions.assignTask,
    });
    expect(assignButton).toBeInTheDocument();
    fireEvent.click(assignButton);

    // Dialog title appears
    expect(screen.getByRole("heading", { name: "Assign Task" })).toBeInTheDocument();
  });

  it("allows Super Admin to enable self claim on an eligible legacy Global task", async () => {
    const setTask = vi.fn();
    const refresh = vi.fn().mockResolvedValue(undefined);
    const repairedTask = {
      ...mockTask,
      scope: "GLOBAL" as const,
      team: null,
      teamId: null,
      status: "PENDING" as const,
      responsible: null,
      recurrence: null,
      allowSelfClaim: true,
    };
    mocks.useAuth.mockReturnValue({ viewer: { role: "SUPER_ADMIN", userId: "chief-1" } });
    mocks.useTask.mockReturnValue({
      task: { ...repairedTask, allowSelfClaim: false },
      loading: false,
      error: null,
      setTask,
      refresh,
    });
    mocks.updateSelfClaim.mockResolvedValue(repairedTask);

    render(<TaskDetails taskId="task-test-id" />);
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.selfClaimGlobalOpen)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: TASK_DETAILS_STRINGS.actions.enableSelfClaim,
      }),
    );

    await waitFor(() => {
      expect(mocks.updateSelfClaim).toHaveBeenCalledWith("task-test-id", {
        enabled: true,
      });
    });
    expect(setTask).toHaveBeenCalledWith(repairedTask);
    expect(refresh).toHaveBeenCalled();
  });

  it("shows Start Task button for MEMBER on ASSIGNED task", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "member-1" } });
    mocks.useTask.mockReturnValue({
      task: { ...mockTask, status: "ASSIGNED", startedAt: null },
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    expect(screen.getByRole("button", { name: "Start Task" })).toBeInTheDocument();
  });

  it("opens Attachments by default for the Responsible Member on ASSIGNED and IN_PROGRESS tasks", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "member-1" } });
    const hookState = {
      task: { ...mockTask, status: "ASSIGNED" as const, startedAt: null },
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    };
    mocks.useTask.mockReturnValue(hookState);

    const { unmount } = render(<TaskDetails taskId="task-test-id" />);
    expect(screen.getByTestId("attachments-workspace")).toBeInTheDocument();

    unmount();
    mocks.useTask.mockReturnValue({
      ...hookState,
      task: { ...mockTask, status: "IN_PROGRESS" as const },
    });
    render(<TaskDetails taskId="task-test-id" />);
    expect(screen.getByTestId("attachments-workspace")).toBeInTheDocument();
  });

  it("keeps Submissions primary for review workflow statuses", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "member-1" } });
    mocks.useTask.mockReturnValue({
      task: { ...mockTask, status: "REVISION_REQUIRED" },
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);
    expect(screen.getByTestId("submissions-workspace")).toBeInTheDocument();
  });

  it("does not overwrite a manually selected tab after task refetch", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "member-1" } });
    let currentTask: Task = { ...mockTask, status: "ASSIGNED", startedAt: null };
    mocks.useTask.mockImplementation(() => ({
      task: currentTask,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    }));

    const { rerender } = render(<TaskDetails taskId="task-test-id" />);
    expect(screen.getByTestId("attachments-workspace")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /history/i }));
    expect(screen.getByTestId("history-workspace")).toBeInTheDocument();

    currentTask = { ...currentTask, updatedAt: "2026-09-06T12:00:00.000Z" };
    rerender(<TaskDetails taskId="task-test-id" />);
    expect(screen.getByTestId("history-workspace")).toBeInTheDocument();
  });

  it("uses the canonical Start response and switches to Attachments", async () => {
    const setTask = vi.fn();
    const refresh = vi.fn().mockResolvedValue(undefined);
    const assignedTask: Task = { ...mockTask, status: "ASSIGNED", startedAt: null };
    const startedTask: Task = {
      ...assignedTask,
      status: "IN_PROGRESS",
      startedAt: "2026-09-01T10:30:00.000Z",
    };
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "member-1" } });
    mocks.useTask.mockReturnValue({
      task: assignedTask,
      loading: false,
      error: null,
      setTask,
      refresh,
    });
    mocks.start.mockResolvedValueOnce(startedTask);

    render(<TaskDetails taskId="task-test-id" />);
    fireEvent.click(screen.getByRole("button", { name: "Start Task" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Start Task" })[1]);

    await waitFor(() => expect(mocks.start).toHaveBeenCalledWith("task-test-id"));
    expect(setTask).toHaveBeenCalledWith(startedTask);
    expect(screen.getByTestId("attachments-workspace")).toBeInTheDocument();
  });

  it("uses the canonical Claim response, hides Claim, shows Start, and opens Attachments", async () => {
    let currentTask: Task = {
      ...mockTask,
      status: "PENDING",
      startedAt: null,
      allowSelfClaim: true,
      responsible: null,
      recurrence: null,
    };
    const refresh = vi.fn().mockResolvedValue(undefined);
    const claimedTask: Task = {
      ...currentTask,
      status: "ASSIGNED",
      allowSelfClaim: true,
      responsible: { id: "member-1", name: "Member One", role: "MEMBER" },
    };
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "member-1" } });
    mocks.useTask.mockImplementation(() => ({
      task: currentTask,
      loading: false,
      error: null,
      setTask: (nextTask: Task) => {
        currentTask = nextTask;
      },
      refresh,
    }));
    mocks.claim.mockResolvedValueOnce(claimedTask);

    const { rerender } = render(<TaskDetails taskId="task-test-id" />);
    expect(
      screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.claimTask }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.claimTask }));

    await waitFor(() => expect(mocks.claim).toHaveBeenCalledWith("task-test-id"));
    rerender(<TaskDetails taskId="task-test-id" />);

    expect(
      screen.queryByRole("button", { name: TASK_DETAILS_STRINGS.actions.claimTask }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start Task" })).toBeInTheDocument();
    expect(screen.getByTestId("attachments-workspace")).toBeInTheDocument();
  });

  it("shows the Claim action to an ADMIN on a GLOBAL task only", () => {
    const globalTask: Task = {
      ...mockTask,
      scope: "GLOBAL",
      teamId: null,
      status: "PENDING",
      startedAt: null,
      allowSelfClaim: true,
      responsible: null,
      recurrence: null,
    };
    mocks.useAuth.mockReturnValue({ viewer: { role: "ADMIN", userId: "admin-1" } });
    mocks.useTask.mockReturnValue({
      task: globalTask,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    const { unmount } = render(<TaskDetails taskId="task-test-id" />);
    expect(
      screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.claimTask }),
    ).toBeInTheDocument();
    unmount();

    mocks.useTask.mockReturnValue({
      task: { ...globalTask, scope: "TEAM", teamId: "team-alpha-id" },
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });
    render(<TaskDetails taskId="task-test-id" />);
    expect(
      screen.queryByRole("button", { name: TASK_DETAILS_STRINGS.actions.claimTask }),
    ).not.toBeInTheDocument();
  });

  it("keeps Attachments active through Claim then Start", async () => {
    let currentTask: Task = {
      ...mockTask,
      status: "PENDING",
      startedAt: null,
      allowSelfClaim: true,
      responsible: null,
      recurrence: null,
    };
    const refresh = vi.fn().mockResolvedValue(undefined);
    const claimedTask: Task = {
      ...currentTask,
      status: "ASSIGNED",
      responsible: { id: "member-1", name: "Member One", role: "MEMBER" },
    };
    const startedTask: Task = {
      ...claimedTask,
      status: "IN_PROGRESS",
      startedAt: "2026-09-01T10:30:00.000Z",
    };

    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "member-1" } });
    mocks.useTask.mockImplementation(() => ({
      task: currentTask,
      loading: false,
      error: null,
      setTask: (nextTask: Task) => {
        currentTask = nextTask;
      },
      refresh,
    }));
    mocks.claim.mockResolvedValueOnce(claimedTask);
    mocks.start.mockResolvedValueOnce(startedTask);

    const { rerender } = render(<TaskDetails taskId="task-test-id" />);
    fireEvent.click(screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.claimTask }));
    await waitFor(() => expect(mocks.claim).toHaveBeenCalledWith("task-test-id"));
    rerender(<TaskDetails taskId="task-test-id" />);
    expect(screen.getByTestId("attachments-workspace")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Start Task" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Start Task" })[1]);
    await waitFor(() => expect(mocks.start).toHaveBeenCalledWith("task-test-id"));
    rerender(<TaskDetails taskId="task-test-id" />);

    expect(screen.getByTestId("attachments-workspace")).toBeInTheDocument();
  });

  it("renders global task details and scope badge when scope is GLOBAL", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "SUPER_ADMIN", userId: "super-1" } });
    mocks.useTask.mockReturnValue({
      task: {
        ...mockTask,
        scope: "GLOBAL",
        team: null,
        teamId: null,
        distribution: {
          status: "SENT",
          scheduledAt: "2026-09-12T00:00:00.000Z",
          sentAt: "2026-09-12T00:00:00.000Z",
        },
      },
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    expect(
      screen.getAllByText(TASK_DETAILS_STRINGS.metadata.scopeGlobal).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.distributionSent)).toBeInTheDocument();
  });

  it("shows the Open Claim workspace instead of private Team panels", () => {
    mocks.useAuth.mockReturnValue({
      viewer: {
        role: "MEMBER",
        userId: "member-1",
        scope: { type: "MEMBER", teamId: "team-alpha-id" },
      },
    });
    mocks.useTask.mockReturnValue({
      task: {
        ...mockTask,
        scope: "TEAM",
        status: "PENDING",
        startedAt: null,
        completedAt: null,
        responsible: null,
        recurrence: null,
        allowSelfClaim: true,
        completionMode: "REVIEW_REQUIRED",
        team: { id: "team-alpha-id", name: "Team Alpha" },
      },
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    expect(screen.getByText(TASK_DETAILS_STRINGS.sections.openClaim)).toBeInTheDocument();
    expect(
      screen.getByText(TASK_DETAILS_STRINGS.sections.openClaimDescription),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("submissions-workspace")).not.toBeInTheDocument();
    expect(screen.queryByTestId("attachments-workspace")).not.toBeInTheDocument();
    expect(screen.queryByTestId("history-workspace")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.claimTask }),
    ).toBeInTheDocument();
  });

  it("keeps the full workspace for GLOBAL discovery", () => {
    mocks.useAuth.mockReturnValue({
      viewer: {
        role: "MEMBER",
        userId: "member-1",
        scope: { type: "MEMBER", teamId: "team-alpha-id" },
      },
    });
    mocks.useTask.mockReturnValue({
      task: {
        ...mockTask,
        scope: "GLOBAL",
        team: null,
        teamId: null,
        status: "PENDING",
        startedAt: null,
        responsible: null,
        recurrence: null,
        allowSelfClaim: true,
        completionMode: "DIRECT",
      },
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    expect(screen.queryByText(TASK_DETAILS_STRINGS.sections.openClaim)).not.toBeInTheDocument();
    expect(screen.getByTestId("submissions-workspace")).toBeInTheDocument();
  });

  it("renders all workflow steps as completed (with checkmarks, no number 5) when task is COMPLETED", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "SUPER_ADMIN", userId: "super-1" } });
    mocks.useTask.mockReturnValue({
      task: {
        ...mockTask,
        status: "COMPLETED",
        completedAt: "2026-10-01T00:00:00.000Z",
      },
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    // No step should display the number 5 (they are all completed)
    expect(screen.queryByText("5")).not.toBeInTheDocument();
    expect(screen.getAllByText("Completed").length).toBeGreaterThanOrEqual(1);
  });
});

describe("TaskDetails voluntary release", () => {
  const releasableTask = (overrides: Partial<Task> = {}): Task => ({
    ...mockTask,
    status: "ASSIGNED",
    startedAt: null,
    scope: "GLOBAL",
    allowSelfClaim: true,
    recurrence: null,
    responsible: { id: "user-test", name: "Responsible", role: "MEMBER" },
    ...overrides,
  });

  it("offers Release to the responsible user of unstarted self-claimed work", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "user-test" } });
    mocks.useTask.mockReturnValue({
      task: releasableTask(),
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    expect(
      screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.releaseTask }),
    ).toBeInTheDocument();
  });

  it("never offers Release for administratively assigned work", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "user-test" } });
    mocks.useTask.mockReturnValue({
      task: releasableTask({ allowSelfClaim: false }),
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    expect(
      screen.queryByRole("button", { name: TASK_DETAILS_STRINGS.actions.releaseTask }),
    ).not.toBeInTheDocument();
  });

  it("confirms once, keeps a GLOBAL Task on the page and refreshes it", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mocks.release.mockResolvedValue({ ...releasableTask(), status: "PENDING", responsible: null });
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "user-test" } });
    mocks.useTask.mockReturnValue({
      task: releasableTask(),
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh,
    });

    render(<TaskDetails taskId="task-test-id" />);

    fireEvent.click(screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.releaseTask }));
    fireEvent.click(screen.getByRole("button", { name: "Release" }));

    await waitFor(() => expect(mocks.release).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("navigates to the accessible Task list after releasing TEAM work", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mocks.release.mockResolvedValue({ ...releasableTask(), status: "PENDING", responsible: null });
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "user-test" } });
    mocks.useTask.mockReturnValue({
      task: releasableTask({ scope: "TEAM", teamId: "team-alpha-id" }),
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh,
    });

    render(<TaskDetails taskId="task-test-id" />);

    fireEvent.click(screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.releaseTask }));
    fireEvent.click(screen.getByRole("button", { name: "Release" }));

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/tasks?released=1"));
    // A former Member must not re-read details or history they can no longer see.
    expect(refresh).not.toHaveBeenCalled();
  });

  it("shows a privacy-safe message when release is refused", async () => {
    mocks.release.mockRejectedValue(
      new OperixApiError("Conflict", {
        status: 409,
        code: "TASK_RELEASE_NOT_ALLOWED",
        details: { reason: "SELF_CLAIM_NOT_ENABLED" },
      }),
    );
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "user-test" } });
    mocks.useTask.mockReturnValue({
      task: releasableTask(),
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    fireEvent.click(screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.releaseTask }));
    fireEvent.click(screen.getByRole("button", { name: "Release" }));

    expect(await screen.findByText("This Task can no longer be released.")).toBeInTheDocument();
  });
});

describe("TaskDetails workspace panels and preserved management actions", () => {
  const richTask = (overrides: Partial<Task> = {}): Task => ({
    ...mockTask,
    status: "ASSIGNED",
    priority: "URGENT",
    scope: "TEAM",
    teamId: "team-alpha-id",
    team: { id: "team-alpha-id", name: "Team Alpha" },
    allowSelfClaim: false,
    dueAt: "2026-09-30T18:00:00.000Z",
    startedAt: null,
    completedAt: null,
    cancelledAt: null,
    createdAt: "2026-09-01T09:00:00.000Z",
    updatedAt: "2026-09-05T12:00:00.000Z",
    isOverdue: true,
    categoryId: "cat-engineering-id",
    completionNote: "Closed with signed checklist.",
    reminderLeadMinutes: 60,
    reminderScheduledAt: "2026-09-30T17:00:00.000Z",
    recurrence: {
      id: "rec-1",
      frequency: "WEEKLY",
      nextOccurrenceAt: "2026-10-07T09:00:00.000Z",
      reminderLeadMinutes: 60,
      distributionLeadMinutes: null,
      isActive: true,
    },
    ...overrides,
  });

  const pendingGlobalTask = (): Task => ({
    ...mockTask,
    scope: "GLOBAL",
    teamId: null,
    team: null,
    status: "PENDING",
    responsible: null,
    allowSelfClaim: true,
    recurrence: null,
    distribution: {
      status: "PENDING",
      scheduledAt: "2026-12-20T10:00:00.000Z",
      sentAt: null,
      leadMinutes: 1440,
    },
  });

  it("renders one h1, header badges, lifecycle dates and real ownership fields", () => {
    const task = richTask();
    mocks.useAuth.mockReturnValue({ viewer: { role: "SUPER_ADMIN", userId: "super-1" } });
    mocks.useTask.mockReturnValue({
      task,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    const { container } = render(<TaskDetails taskId="task-test-id" />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Redesign Operation Matrix" }),
    ).toBeInTheDocument();
    expect(container.querySelector('[data-task-status-pill="ASSIGNED"]')?.textContent).toContain(
      "Assigned",
    );
    expect(container.querySelector('[data-task-priority-pill="URGENT"]')?.textContent).toContain(
      "Urgent",
    );
    expect(screen.getAllByText(TASK_DETAILS_STRINGS.badges.overdue).length).toBeGreaterThanOrEqual(
      1,
    );

    // Lifecycle & Timeline
    expect(screen.getAllByText(formatDisplayDate(task.dueAt ?? "")).length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.startedAt)).toBeInTheDocument();
    expect(
      screen.getAllByText(TASK_DETAILS_STRINGS.metadata.createdAt).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.updatedAt)).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.recurrence)).toBeInTheDocument();
    expect(screen.getByText(/Next Occurrence:/)).toBeInTheDocument();

    // Ownership & Context
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.assignedTo)).toBeInTheDocument();
    expect(screen.getByText("Member One")).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.createdBy)).toBeInTheDocument();
    expect(screen.getByText("Admin One")).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.scope)).toBeInTheDocument();
    expect(screen.getAllByText(TASK_DETAILS_STRINGS.metadata.team).length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getByText("Team Alpha")).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.priority)).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.completionMode)).toBeInTheDocument();
    expect(
      screen.getByText(TASK_DETAILS_STRINGS.metadata.completionModeReview),
    ).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.selfClaim)).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.completionNote)).toBeInTheDocument();
    expect(screen.getByText("Closed with signed checklist.")).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.reminderScheduled)).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.category)).toBeInTheDocument();
    expect(screen.getByText(obfuscateId("cat-engineering-id", "CAT"))).toBeInTheDocument();
    expect(screen.queryByText("cat-engineering-id")).not.toBeInTheDocument();
  });

  it("shows Unassigned and None truthfully when the Task has no responsible user or Team", () => {
    mocks.useAuth.mockReturnValue({ viewer: { role: "SUPER_ADMIN", userId: "super-1" } });
    mocks.useTask.mockReturnValue({
      task: richTask({
        scope: "INDIVIDUAL",
        teamId: null,
        team: null,
        responsible: null,
        recurrence: null,
        reminderLeadMinutes: null,
        completionNote: null,
        categoryId: null,
      }),
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.unassigned)).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.none)).toBeInTheDocument();
    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.scopeIndividual)).toBeInTheDocument();
    expect(
      screen.queryByText(TASK_DETAILS_STRINGS.metadata.completionNote),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(TASK_DETAILS_STRINGS.metadata.reminder)).not.toBeInTheDocument();
  });

  it("lets an authorized Admin reschedule a pending distribution with the existing payload", async () => {
    const task = pendingGlobalTask();
    const setTask = vi.fn();
    const refresh = vi.fn().mockResolvedValue(undefined);
    mocks.useAuth.mockReturnValue({
      viewer: {
        role: "ADMIN",
        userId: "admin-1",
        scope: { type: "ADMIN", teamIds: ["team-alpha-id"] },
      },
    });
    mocks.useTask.mockReturnValue({
      task,
      loading: false,
      error: null,
      setTask,
      refresh,
    });
    mocks.rescheduleDistribution.mockResolvedValue({
      ...task,
      distribution: {
        status: "PENDING",
        scheduledAt: new Date("2026-12-22T10:30").toISOString(),
        sentAt: null,
        leadMinutes: 1440,
      },
    });

    render(<TaskDetails taskId="task-test-id" />);

    expect(screen.getByText(TASK_DETAILS_STRINGS.metadata.distributionPending)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: TASK_DETAILS_STRINGS.distributionManagement.reschedule }),
    );

    const rescheduleInput = screen.getByLabelText(
      TASK_DETAILS_STRINGS.distributionManagement.reschedule,
    );
    fireEvent.change(rescheduleInput, { target: { value: "2026-12-22T10:30" } });
    fireEvent.click(
      screen.getByRole("button", { name: TASK_DETAILS_STRINGS.distributionManagement.reschedule }),
    );

    await waitFor(() =>
      expect(mocks.rescheduleDistribution).toHaveBeenCalledWith("task-test-id", {
        scheduledAt: new Date("2026-12-22T10:30").toISOString(),
      }),
    );
    expect(setTask).toHaveBeenCalled();
    expect(refresh).toHaveBeenCalled();
  });

  it("cancels a pending distribution only after the confirmation dialog is accepted", async () => {
    const task = pendingGlobalTask();
    const refresh = vi.fn().mockResolvedValue(undefined);
    mocks.useAuth.mockReturnValue({ viewer: { role: "SUPER_ADMIN", userId: "super-1" } });
    mocks.useTask.mockReturnValue({
      task,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh,
    });
    mocks.cancelDistribution.mockResolvedValue({ taskId: "task-test-id", status: "CANCELLED" });

    render(<TaskDetails taskId="task-test-id" />);

    const cancelButton = screen.getByRole("button", {
      name: TASK_DETAILS_STRINGS.distributionManagement.cancelDistribution,
    });
    fireEvent.click(cancelButton);
    expect(
      screen.getByRole("alertdialog", {
        name: TASK_DETAILS_STRINGS.distributionManagement.confirmCancelTitle,
      }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: TASK_DETAILS_STRINGS.distributionManagement.confirmCancelDismiss,
      }),
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(mocks.cancelDistribution).not.toHaveBeenCalled();

    fireEvent.click(cancelButton);
    fireEvent.click(
      screen.getByRole("button", {
        name: TASK_DETAILS_STRINGS.distributionManagement.confirmCancelAction,
      }),
    );

    await waitFor(() => expect(mocks.cancelDistribution).toHaveBeenCalledWith("task-test-id"));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  it("does not render distribution management actions for a MEMBER", () => {
    const task = pendingGlobalTask();
    mocks.useAuth.mockReturnValue({ viewer: { role: "MEMBER", userId: "member-1" } });
    mocks.useTask.mockReturnValue({
      task,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskDetails taskId="task-test-id" />);

    expect(
      screen.queryByRole("button", {
        name: TASK_DETAILS_STRINGS.distributionManagement.cancelDistribution,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: TASK_DETAILS_STRINGS.distributionManagement.reschedule,
      }),
    ).not.toBeInTheDocument();
  });
});

describe("TaskDetails unified workflow actions", () => {
  const adminViewer = {
    role: "ADMIN" as const,
    userId: "admin-1",
    status: "ACTIVE" as const,
    scope: { type: "ADMIN" as const, teamIds: ["team-alpha-id"] },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listCategories.mockResolvedValue([]);
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  function renderTask(task: Partial<Task>) {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mocks.useAuth.mockReturnValue({ viewer: adminViewer });
    mocks.useTask.mockReturnValue({
      task: { ...mockTask, ...task } as Task,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh,
    });
    render(<TaskDetails taskId="task-test-id" />);
    return refresh;
  }

  it("labels the assignment action Reassign Task for an already-responsible Task", () => {
    renderTask({
      status: "ASSIGNED",
      startedAt: null,
      responsible: { id: "member-1", name: "Member One", role: "MEMBER" },
    });

    const button = screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.reassignTask });
    fireEvent.click(button);

    const dialog = screen.getByRole("dialog", { name: "Reassign Task" });
    expect(within(dialog).getByRole("button", { name: "Reassign Task" })).toBeDisabled();
  });

  it("cancels an unstarted Task only after explicit confirmation with a note", async () => {
    const refresh = renderTask({ status: "PENDING", startedAt: null, responsible: null });
    mocks.cancel.mockResolvedValue({
      ...mockTask,
      status: "CANCELLED",
      cancelledAt: "2026-09-01T12:00:00.000Z",
    });

    fireEvent.click(screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.cancelTask }));
    const dialog = screen.getByRole("dialog", { name: "Cancel Task" });
    fireEvent.change(within(dialog).getByLabelText("Cancellation note (optional)"), {
      target: { value: "Duplicate request" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel Task" }));

    await waitFor(() =>
      expect(mocks.cancel).toHaveBeenCalledWith("task-test-id", { note: "Duplicate request" }),
    );
    expect(refresh).toHaveBeenCalled();
  });

  it("hides Cancel Task for a started Task and for Members", () => {
    renderTask({ status: "IN_PROGRESS" });
    expect(
      screen.queryByRole("button", { name: TASK_DETAILS_STRINGS.actions.cancelTask }),
    ).not.toBeInTheDocument();

    mocks.useAuth.mockReturnValue({
      viewer: {
        role: "MEMBER",
        userId: "member-1",
        status: "ACTIVE",
        scope: { type: "MEMBER", teamId: "team-alpha-id" },
      },
    });
    expect(
      screen.queryByRole("button", { name: TASK_DETAILS_STRINGS.actions.cancelTask }),
    ).not.toBeInTheDocument();
  });

  it("uses real category options and submits the selected category id", async () => {
    mocks.listCategories.mockResolvedValue([
      { id: "cat-cold", name: "Cold Chain", description: null, isActive: true },
    ]);
    mocks.update.mockResolvedValue({ ...mockTask, status: "PENDING", categoryId: "cat-cold" });
    renderTask({ status: "PENDING", startedAt: null, responsible: null });

    fireEvent.click(screen.getByRole("button", { name: "Edit Task" }));
    const categoryCombobox = await screen.findByRole("combobox", { name: "Category" });
    selectGlideOption(categoryCombobox, "Cold Chain");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(
        "task-test-id",
        expect.objectContaining({ categoryId: "cat-cold" }),
      ),
    );
  });

  it("edits recurrence reminders and pauses or resumes the series", async () => {
    mocks.getRecurrence.mockResolvedValue({
      id: "rec-1",
      frequency: "WEEKLY",
      nextOccurrenceAt: "2026-10-01T09:00:00.000Z",
      reminderLeadMinutes: 1440,
      distributionLeadMinutes: null,
      isActive: true,
    });
    mocks.updateRecurrence.mockResolvedValue({
      id: "rec-1",
      frequency: "WEEKLY",
      nextOccurrenceAt: "2026-10-01T09:00:00.000Z",
      reminderLeadMinutes: null,
      distributionLeadMinutes: null,
      isActive: true,
    });
    renderTask({
      status: "ASSIGNED",
      startedAt: null,
      recurrence: {
        id: "rec-1",
        frequency: "WEEKLY",
        nextOccurrenceAt: "2026-10-01T09:00:00.000Z",
        reminderLeadMinutes: 1440,
        distributionLeadMinutes: null,
        isActive: true,
      },
    });

    fireEvent.click(
      screen.getByRole("button", { name: TASK_DETAILS_STRINGS.actions.editRecurrence }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Edit Recurrence" });
    await waitFor(() => expect(mocks.getRecurrence).toHaveBeenCalledWith("rec-1"));

    const reminder = within(dialog).getByRole("checkbox", {
      name: TASK_CREATE_STRINGS.settings.deadlineReminder,
    });
    expect(reminder).toBeChecked();
    fireEvent.click(reminder.closest("label")!);
    expect(reminder).not.toBeChecked();

    fireEvent.click(within(dialog).getByRole("button", { name: "Save recurrence" }));
    await waitFor(() =>
      expect(mocks.updateRecurrence).toHaveBeenCalledWith("rec-1", {
        reminderLeadMinutes: null,
        isActive: true,
      }),
    );
  });
});
