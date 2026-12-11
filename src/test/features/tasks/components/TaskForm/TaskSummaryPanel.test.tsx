import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TaskSummaryPanel } from "@/features/tasks/components/TaskForm/TaskSummaryPanel";
import { TaskToggle } from "@/features/tasks/components/TaskForm/TaskToggle";
import { TASK_CREATE_STRINGS } from "@/utils/task-strings";

const baseProps = {
  title: "",
  assignee: null,
  assigneeHint: null,
  team: null,
  priority: "MEDIUM" as const,
  dueAt: "",
  dueLabel: null,
  recurrenceLabel: TASK_CREATE_STRINGS.recurrence.modeNone,
};

const row = (field: string) => document.querySelector(`[data-task-summary="${field}"]`);

describe("TaskSummaryPanel", () => {
  it("prints absence markers for fields the user has not chosen yet", () => {
    render(<TaskSummaryPanel {...baseProps} />);

    expect(row("title")?.textContent).toContain(TASK_CREATE_STRINGS.summary.notSet);
    expect(row("assignee")?.textContent).toContain(TASK_CREATE_STRINGS.summary.notSet);
    expect(row("team")?.textContent).toContain(TASK_CREATE_STRINGS.summary.notSet);
    expect(row("due")?.textContent).toContain(TASK_CREATE_STRINGS.summary.notSet);
  });

  it("mirrors the live form values once they are chosen", () => {
    render(
      <TaskSummaryPanel
        {...baseProps}
        title="  Verify cold chain logs  "
        assignee="Priya Mehta"
        team="Operations"
        priority="HIGH"
        dueAt="2026-12-15T09:00"
        dueLabel="15 Dec 2026, 09:00 AM"
        recurrenceLabel={TASK_CREATE_STRINGS.recurrence.modeWeekly}
      />,
    );

    // Leading/trailing whitespace is never echoed into the preview.
    expect(row("title")?.textContent).toContain("Verify cold chain logs");
    expect(row("assignee")?.textContent).toContain("Priya Mehta");
    expect(row("team")?.textContent).toContain("Operations");
    expect(row("priority")?.textContent).toContain(TASK_CREATE_STRINGS.priorities.HIGH.label);
    expect(row("due")?.textContent).toContain("15 Dec 2026, 09:00 AM");
    expect(row("recurrence")?.textContent).toContain(TASK_CREATE_STRINGS.recurrence.modeWeekly);
  });

  it("explains an open-claim task without inventing an assignee", () => {
    render(
      <TaskSummaryPanel
        {...baseProps}
        assigneeHint="Open claim: the first eligible member can take this Task."
      />,
    );

    expect(screen.getByText(/open claim: the first eligible member/i)).toBeInTheDocument();
    expect(row("assignee")?.textContent).toContain(TASK_CREATE_STRINGS.summary.notSet);
  });

  it("shows the Everyone batch label instead of a single responsible user", () => {
    render(<TaskSummaryPanel {...baseProps} assignee={TASK_CREATE_STRINGS.summary.everyone} />);

    expect(row("assignee")?.textContent).toContain(TASK_CREATE_STRINGS.summary.everyone);
  });
});

describe("TaskToggle", () => {
  it("stays a native checkbox with an exact accessible name", () => {
    render(
      <TaskToggle
        id="toggle-one"
        checked={false}
        onChange={() => {}}
        label="Deadline Reminder"
        note="Notify before the deadline"
      />,
    );

    const toggle = screen.getByRole("checkbox", { name: "Deadline Reminder" });
    expect(toggle).not.toBeChecked();
    // The note is descriptive copy, never part of the accessible name.
    expect(screen.getByText("Notify before the deadline")).toBeInTheDocument();
  });

  it("reflects the checked and disabled state it is given", () => {
    const { rerender } = render(
      <TaskToggle id="toggle-two" checked onChange={() => {}} label="Global Broadcast" />,
    );

    expect(screen.getByRole("checkbox", { name: "Global Broadcast" })).toBeChecked();

    rerender(
      <TaskToggle
        id="toggle-two"
        checked={false}
        disabled
        onChange={() => {}}
        label="Global Broadcast"
      />,
    );

    const toggle = screen.getByRole("checkbox", { name: "Global Broadcast" });
    expect(toggle).not.toBeChecked();
    expect(toggle).toBeDisabled();
  });
});
