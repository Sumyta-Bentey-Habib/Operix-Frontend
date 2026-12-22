import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TaskAssignmentDialog } from "@/features/tasks/components/TaskAssignmentDialog";
import type { Task, TaskAssignmentRecommendationResponse } from "@/features/tasks/types/task.types";

const mocks = vi.hoisted(() => ({
  generateAssignmentRecommendations: vi.fn(),
}));

vi.mock("@/features/tasks/api/task.api", () => ({
  taskApi: {
    generateAssignmentRecommendations: mocks.generateAssignmentRecommendations,
  },
}));

vi.mock("@/features/tasks/components/TaskAssigneePicker", () => ({
  TaskAssigneePicker: ({
    onSelect,
    onClear,
    selectedMemberId,
    teamId,
    teamName,
    variant,
  }: {
    onSelect: (member: {
      id: string;
      name: string;
      designation: string | null;
      employeeId: string | null;
      email: string;
    }) => void;
    onClear?: () => void;
    selectedMemberId: string;
    teamId?: string | null;
    teamName?: string | null;
    variant?: string;
  }) => (
    <div
      data-testid="assignee-picker"
      data-team-id={teamId ?? ""}
      data-team-name={teamName ?? ""}
      data-variant={variant}
    >
      <button
        type="button"
        onClick={() =>
          onSelect({
            id: "member-manual",
            name: "Manual Member",
            designation: "Executive",
            employeeId: "EMP-7",
            email: "manual@example.com",
          })
        }
      >
        Select Manual Member
      </button>
      <span data-testid="selected-member-id">{selectedMemberId}</span>
      <button type="button" onClick={onClear}>
        Clear manual selection
      </button>
    </div>
  ),
}));

const task = (id = "task-1"): Task => ({
  id,
  referenceCode: "TASK-20261024-0001",
  title: "Review inventory variance",
  description: null,
  remarks: null,
  priority: "HIGH",
  status: "PENDING",
  scope: "TEAM",
  dueAt: "2026-10-28T09:00:00.000Z",
  startedAt: null,
  completedAt: null,
  cancelledAt: null,
  categoryId: null,
  createdAt: "2026-10-24T00:00:00.000Z",
  updatedAt: "2026-10-24T00:00:00.000Z",
  isOverdue: false,
});

const result: TaskAssignmentRecommendationResponse = {
  taskId: "task-1",
  asOf: "2026-10-24T00:00:00.000Z",
  decision: "RECOMMEND",
  summary: "Member One has the lowest current workload among considered candidates.",
  recommendations: [
    {
      rank: 1,
      member: {
        id: "member-1",
        name: "Member One",
        designation: "Executive",
        teamName: "Operations",
      },
      metrics: {
        activeTasks: 1,
        overdueTasks: 0,
        activeUrgentTasks: 0,
        activeHighTasks: 1,
        completionRate: 92,
        onTimeRate: 88,
        averageCompletionMinutes: 180,
        relevantCategoryCompletedTasks: 4,
        relevantCategoryOnTimeTasks: 3,
      },
      rationale: "Low active workload and relevant completed work.",
      strengths: ["No overdue Tasks"],
      cautions: ["Schedules are not modeled"],
    },
  ],
  confidence: "MEDIUM",
  limitations: ["Schedules, leave, and capacity are not modeled."],
  meta: {
    provider: "gemini",
    model: "gemini-test",
    attempts: 1,
    latencyMs: 100,
    eligibleCandidates: 3,
    consideredCandidates: 3,
  },
};

beforeEach(() => {
  mocks.generateAssignmentRecommendations.mockReset();
});

describe("TaskAssignmentDialog", () => {
  it("generates only on demand and selecting a recommendation does not assign", async () => {
    mocks.generateAssignmentRecommendations.mockResolvedValue(result);
    const onSubmit = vi.fn();

    render(
      <TaskAssignmentDialog
        task={task()}
        pending={false}
        error={null}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    expect(mocks.generateAssignmentRecommendations).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/assignment note/i), {
      target: { value: "Keep this note" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Generate Recommendations" }));

    expect(await screen.findByText("Member One")).toBeInTheDocument();
    expect(mocks.generateAssignmentRecommendations).toHaveBeenCalledWith(
      "task-1",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Select Member: Member One" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/assignment note/i)).toHaveValue("Keep this note");
    expect(document.querySelector('[data-selected-member="member-1"]')?.textContent).toContain(
      "Member One",
    );
    expect(document.querySelector('[data-selected-member="member-1"]')?.textContent).toContain(
      "Executive · Operations",
    );

    fireEvent.click(screen.getByRole("button", { name: "Assign Task" }));
    expect(onSubmit).toHaveBeenCalledWith({
      responsibleUserId: "member-1",
      memberId: "member-1",
      note: "Keep this note",
    });
  });

  it("names each recommendation button after its Member and toggles selection off", async () => {
    const twoRecommendations: TaskAssignmentRecommendationResponse = {
      ...result,
      recommendations: [
        ...result.recommendations,
        {
          ...result.recommendations[0],
          rank: 2,
          member: {
            id: "member-2",
            name: "Member Two",
            designation: "Planning",
            teamName: "Operations",
          },
        },
      ],
    };
    mocks.generateAssignmentRecommendations.mockResolvedValue(twoRecommendations);

    render(
      <TaskAssignmentDialog
        task={task()}
        pending={false}
        error={null}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Generate Recommendations" }));
    const selectOne = await screen.findByRole("button", { name: "Select Member: Member One" });
    expect(screen.getByRole("button", { name: "Select Member: Member Two" })).toBeInTheDocument();
    expect(selectOne).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(selectOne);
    expect(document.querySelector('[data-selected-member="member-1"]')?.textContent).toContain(
      "Member One",
    );

    const clearOne = screen.getByRole("button", {
      name: "Selected: Member One. Clear selection",
    });
    expect(clearOne).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(clearOne);
    expect(document.querySelector('[data-selected-member=""]')).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Assign Task" })).toBeDisabled();
  });

  it("keeps the manual picker available when recommendation generation fails", async () => {
    mocks.generateAssignmentRecommendations.mockRejectedValue(new Error("provider unavailable"));
    const onSubmit = vi.fn();

    render(
      <TaskAssignmentDialog
        task={task()}
        pending={false}
        error={null}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Generate Recommendations" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "AI recommendations are temporarily unavailable. You can continue assigning this Task manually.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Select Manual Member" }));
    fireEvent.click(screen.getByRole("button", { name: "Assign Task" }));
    expect(onSubmit).toHaveBeenCalledWith({
      responsibleUserId: "member-manual",
      memberId: "member-manual",
    });
  });

  it("shows the supported Task identity context and keeps assignment disabled until selection", () => {
    const onSubmit = vi.fn();
    const contextTask: Task = {
      ...task(),
      status: "ASSIGNED",
      priority: "URGENT",
      teamId: "team-alpha",
      team: { id: "team-alpha", name: "Operations" },
      responsible: { id: "current-member", name: "Current Member", role: "MEMBER" },
    };

    render(
      <TaskAssignmentDialog
        task={contextTask}
        pending={false}
        error={null}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Reassign Task" });
    expect(within(dialog).getByText("TASK-20261024-0001")).toBeInTheDocument();
    expect(within(dialog).getByText("Review inventory variance")).toBeInTheDocument();
    expect(within(dialog).getByText("Assigned")).toBeInTheDocument();
    expect(within(dialog).getByText("Urgent")).toBeInTheDocument();
    expect(within(dialog).getByText("28 Oct 2026")).toBeInTheDocument();
    expect(within(dialog).getByText("Team · Operations")).toBeInTheDocument();
    expect(within(dialog).getByText("Current Member")).toBeInTheDocument();

    const picker = screen.getByTestId("assignee-picker");
    expect(picker).toHaveAttribute("data-variant", "assignment");
    expect(picker).toHaveAttribute("data-team-id", "team-alpha");
    expect(picker).toHaveAttribute("data-team-name", "Operations");

    const assign = within(dialog).getByRole("button", { name: "Reassign Task" });
    expect(assign).toBeDisabled();
    expect(within(dialog).getByText("No Member selected")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Select Manual Member" }));

    const selected = dialog.querySelector('[data-selected-member="member-manual"]');
    expect(selected).toHaveTextContent("Manual Member");
    expect(selected).toHaveTextContent("Executive · Operations");
    expect(assign).toBeEnabled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("reports assignment failures while keeping the current selection available", () => {
    const onSubmit = vi.fn();

    render(
      <TaskAssignmentDialog
        task={task()}
        pending={false}
        error="This Task can no longer be assigned in its current status."
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Select Manual Member" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This Task can no longer be assigned in its current status.",
    );
    expect(screen.getByRole("button", { name: "Assign Task" })).toBeEnabled();
  });

  it("shows pending state, prevents a duplicate submit and blocks dismissal while pending", () => {
    const onClose = vi.fn();
    const onSubmit = vi.fn();
    const { rerender } = render(
      <TaskAssignmentDialog
        task={task()}
        pending={false}
        error={null}
        onSubmit={onSubmit}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Select Manual Member" }));

    rerender(
      <TaskAssignmentDialog
        task={task()}
        pending
        error={null}
        onSubmit={onSubmit}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole("button", { name: "Assigning..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Close dialog" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Assigning..." }));
    fireEvent.keyDown(document, { key: "Escape" });
    const backdrop = document.body.querySelector('[role="presentation"]');
    expect(backdrop).not.toBeNull();
    fireEvent.mouseDown(backdrop as HTMLElement);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes on Escape, restores focus and ignores backdrop dismissal until expected", () => {
    const Harness = () => {
      const [openTask, setOpenTask] = useState<Task | null>(null);
      return (
        <div>
          <button type="button" onClick={() => setOpenTask(task())}>
            Open assignment
          </button>
          <TaskAssignmentDialog
            task={openTask}
            pending={false}
            error={null}
            onSubmit={vi.fn()}
            onClose={() => setOpenTask(null)}
          />
        </div>
      );
    };

    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Open assignment" });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Assign Task" });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(document.body.style.overflow).toBe("hidden");

    const close = screen.getByRole("button", { name: "Close dialog" });
    const cancel = screen.getByRole("button", { name: "Cancel" });

    close.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(cancel);

    cancel.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(close);

    dialog.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(close);

    dialog.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(cancel);

    fireEvent.mouseDown(dialog);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
    expect(document.body.style.overflow).toBe("");
  });

  it("aborts and clears a stale recommendation request when the Task changes", async () => {
    let signal: AbortSignal | undefined;
    let resolveRequest: ((value: TaskAssignmentRecommendationResponse) => void) | undefined;
    mocks.generateAssignmentRecommendations.mockImplementation(
      (_taskId: string, options?: { signal?: AbortSignal }) => {
        signal = options?.signal;
        return new Promise((resolve) => {
          resolveRequest = resolve;
        });
      },
    );

    const { rerender } = render(
      <TaskAssignmentDialog
        task={task("task-1")}
        pending={false}
        error={null}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Generate Recommendations" }));
    await waitFor(() => expect(signal).toBeDefined());
    expect(screen.getByRole("button", { name: "Generating..." })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Reviewing current Operix metrics...");

    rerender(
      <TaskAssignmentDialog
        task={task("task-2")}
        pending={false}
        error={null}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    await waitFor(() => expect(signal?.aborted).toBe(true));
    expect(screen.getByRole("button", { name: "Generate Recommendations" })).toBeEnabled();

    await act(async () => {
      resolveRequest?.(result);
    });
    expect(screen.queryByText("Member One")).not.toBeInTheDocument();
  });
});
