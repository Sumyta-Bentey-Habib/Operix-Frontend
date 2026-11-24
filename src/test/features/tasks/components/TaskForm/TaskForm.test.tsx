import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { useBulkRecipientPreview } from "@/features/tasks/hooks/use-bulk-recipient-preview";
import type { Member } from "@/features/members/types/member.types";
import type { Team } from "@/features/teams/types/team.types";
import type { BulkRecipientPreviewResponse } from "@/features/tasks/types/task.types";
import type { OperixViewer } from "@/types/auth";
import { TASK_CREATE_STRINGS } from "@/utils/task-strings";

vi.mock("@/features/tasks/hooks/use-bulk-recipient-preview", () => ({
  useBulkRecipientPreview: vi.fn(),
}));

const previewMock = vi.mocked(useBulkRecipientPreview);

const idlePreview = {
  status: "idle" as const,
  data: null,
  message: null,
  refresh: vi.fn(),
};

const eligiblePreview = (
  counts: { admins: number; members: number } = { admins: 1, members: 1 },
): BulkRecipientPreviewResponse => ({
  scope: "GLOBAL",
  team: null,
  eligibility: {
    status: "ELIGIBLE",
    reason: null,
    counts: { ...counts, eligible: counts.admins + counts.members, blocked: 0 },
    blocked: [],
    blockedTruncated: false,
  },
});

const blockedPreview = (blocked = 0): BulkRecipientPreviewResponse => ({
  scope: "GLOBAL",
  team: null,
  eligibility: {
    status: "BLOCKED",
    reason: "NO_ACTIVE_RECIPIENTS",
    counts: { admins: 0, members: 0, eligible: 0, blocked },
    blocked: [],
    blockedTruncated: false,
  },
});

vi.mock("@/features/tasks/components/TaskTeamPicker", () => ({
  TaskTeamPicker: ({ onSelect }: { onSelect: (team: Team) => void }) => (
    <div data-testid="team-picker">
      <button
        type="button"
        onClick={() =>
          onSelect({
            id: "team-a-id",
            name: "Team A",
            adminId: "admin-1",
            createdAt: "2026-10-01T00:00:00.000Z",
            updatedAt: "2026-10-01T00:00:00.000Z",
          })
        }
      >
        Select Team A
      </button>
      <button
        type="button"
        onClick={() =>
          onSelect({
            id: "team-b-id",
            name: "Team B",
            adminId: "admin-2",
            createdAt: "2026-10-01T00:00:00.000Z",
            updatedAt: "2026-10-01T00:00:00.000Z",
          })
        }
      >
        Select Team B
      </button>
    </div>
  ),
}));

vi.mock("@/features/tasks/components/TaskAssigneePicker", () => ({
  TaskAssigneePicker: ({
    onSelect,
    teamId,
  }: {
    onSelect: (member: Member) => void;
    teamId?: string | null;
  }) => (
    <div data-testid="assignee-picker" data-team-id={teamId ?? ""}>
      <button
        type="button"
        onClick={() =>
          onSelect({
            id: "member-1",
            name: "Member One",
            role: "MEMBER",
            email: "member@example.com",
            employeeId: null,
            designation: null,
            status: "ACTIVE",
            createdAt: "2026-10-01T00:00:00.000Z",
            updatedAt: "2026-10-01T00:00:00.000Z",
          })
        }
      >
        Select Member One
      </button>
    </div>
  ),
}));

vi.mock("@/components/ui/DateTimePicker", () => ({
  DateTimePicker: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
    <input
      aria-label="mock date"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

const superAdmin: OperixViewer = {
  userId: "chief-1",
  role: "SUPER_ADMIN",
  status: "ACTIVE",
  scope: { type: "GLOBAL" },
};

beforeEach(() => {
  previewMock.mockReset();
  previewMock.mockReturnValue(idlePreview);
});

describe("TaskForm self claim policy", () => {
  it("sends allowSelfClaim true for a one time unassigned Global task", () => {
    const onSubmit = vi.fn();
    render(<TaskForm pending={false} error={null} viewer={superAdmin} onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Open global work" },
    });
    fireEvent.click(screen.getByRole("radio", { name: TASK_CREATE_STRINGS.fields.scopeGlobal }));
    expect(screen.getByText(/open to all active members/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Open global work",
        scope: "GLOBAL",
        completionMode: "DIRECT",
        allowSelfClaim: true,
      }),
    );
  });

  it("turns Global self claim off when a Responsible user is selected", () => {
    const onSubmit = vi.fn();
    render(<TaskForm pending={false} error={null} viewer={superAdmin} onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Assigned global work" },
    });
    fireEvent.click(screen.getByRole("radio", { name: TASK_CREATE_STRINGS.fields.scopeGlobal }));
    fireEvent.click(screen.getByRole("button", { name: "Select Member One" }));
    expect(
      screen.getByText(/disabled because this global task already has a responsible user/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Assigned global work",
        scope: "GLOBAL",
        responsibleUserId: "member-1",
        allowSelfClaim: false,
      }),
    );
  });
});

describe("TaskForm bulk assignment", () => {
  it("submits one everyone batch and hides single Task configuration", () => {
    const onSubmit = vi.fn();
    const onBulkSubmit = vi.fn();
    render(
      <TaskForm
        pending={false}
        error={null}
        viewer={superAdmin}
        onSubmit={onSubmit}
        onBulkSubmit={onBulkSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Everyone" }));
    fireEvent.click(screen.getByRole("radio", { name: "Global" }));
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Annual compliance review" },
    });
    fireEvent.change(screen.getByLabelText("mock date"), {
      target: { value: "2099-01-01T09:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(onBulkSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Annual compliance review",
        priority: "MEDIUM",
        scope: "GLOBAL",
      }),
    );
  });

  it("submits a recurring Global everyone batch with reminder lead", () => {
    const onBulkSubmit = vi.fn();
    render(
      <TaskForm
        pending={false}
        error={null}
        viewer={superAdmin}
        onSubmit={vi.fn()}
        onBulkSubmit={onBulkSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Everyone" }));
    fireEvent.click(screen.getByRole("radio", { name: "Global" }));
    fireEvent.click(screen.getByRole("radio", { name: TASK_CREATE_STRINGS.recurrence.modeWeekly }));
    fireEvent.click(screen.getByText(TASK_CREATE_STRINGS.reminder.enableLabel));
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Weekly compliance review" },
    });
    fireEvent.change(screen.getByLabelText("mock date"), {
      target: { value: "2099-01-01T09:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onBulkSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: "GLOBAL",
        recurrence: {
          frequency: "WEEKLY",
          reminderLeadMinutes: 1440,
        },
      }),
    );
  });

  it("blocks submission while the eligibility preview reports no recipient set", () => {
    const onBulkSubmit = vi.fn();
    previewMock.mockReturnValue({
      status: "ready",
      data: blockedPreview(),
      message: null,
      refresh: vi.fn(),
    });

    render(
      <TaskForm
        pending={false}
        error={null}
        viewer={superAdmin}
        onSubmit={vi.fn()}
        onBulkSubmit={onBulkSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Everyone" }));
    fireEvent.click(screen.getByRole("radio", { name: "Global" }));
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Blocked everyone batch" },
    });
    fireEvent.change(screen.getByLabelText("mock date"), {
      target: { value: "2099-01-01T09:00" },
    });

    expect(screen.getByText("No active recipients yet")).toBeInTheDocument();
    expect(screen.getByText("Open Admins")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));
    expect(onBulkSubmit).not.toHaveBeenCalled();
  });

  it("allows submission when the preview reports an eligible recipient set", () => {
    const onBulkSubmit = vi.fn();
    previewMock.mockReturnValue({
      status: "ready",
      data: eligiblePreview(),
      message: null,
      refresh: vi.fn(),
    });

    render(
      <TaskForm
        pending={false}
        error={null}
        viewer={superAdmin}
        onSubmit={vi.fn()}
        onBulkSubmit={onBulkSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Everyone" }));
    fireEvent.click(screen.getByRole("radio", { name: "Global" }));
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Eligible everyone batch" },
    });
    fireEvent.change(screen.getByLabelText("mock date"), {
      target: { value: "2099-01-01T09:00" },
    });

    expect(screen.getByText("Recipients ready")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onBulkSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ scope: "GLOBAL", title: "Eligible everyone batch" }),
    );
  });

  it("still allows submission when the preview itself fails", () => {
    const onBulkSubmit = vi.fn();
    previewMock.mockReturnValue({
      status: "error",
      data: null,
      message: "Recipient lookup failed.",
      refresh: vi.fn(),
    });

    render(
      <TaskForm
        pending={false}
        error={null}
        viewer={superAdmin}
        onSubmit={vi.fn()}
        onBulkSubmit={onBulkSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Everyone" }));
    fireEvent.click(screen.getByRole("radio", { name: "Global" }));
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Preview failure batch" },
    });
    fireEvent.change(screen.getByLabelText("mock date"), {
      target: { value: "2099-01-01T09:00" },
    });

    expect(screen.getByText("Recipient check unavailable")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onBulkSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ scope: "GLOBAL", title: "Preview failure batch" }),
    );
  });
});

describe("TaskForm Team-scoped assignee selection", () => {
  const admin: OperixViewer = {
    userId: "admin-1",
    role: "ADMIN",
    status: "ACTIVE",
    scope: { type: "ADMIN", teamIds: ["team-a-id", "team-b-id"] },
  };

  const openRecurringTeamForm = () => {
    const onSubmit = vi.fn();
    render(<TaskForm pending={false} error={null} viewer={admin} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("radio", { name: TASK_CREATE_STRINGS.recurrence.modeWeekly }));
    return onSubmit;
  };

  it("passes the selected Team to the assignee picker", () => {
    openRecurringTeamForm();
    fireEvent.click(screen.getByRole("button", { name: "Select Team A" }));

    expect(screen.getByTestId("assignee-picker")).toHaveAttribute("data-team-id", "team-a-id");
  });

  it("keeps the picker unfiltered until a Team is chosen", () => {
    openRecurringTeamForm();

    expect(screen.getByTestId("assignee-picker")).toHaveAttribute("data-team-id", "");
  });

  it("clears the chosen assignee when the Team changes", () => {
    openRecurringTeamForm();
    fireEvent.click(screen.getByRole("button", { name: "Select Team A" }));
    fireEvent.click(screen.getByRole("button", { name: "Select Member One" }));
    expect(screen.getByText("Member One")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Select Team B" }));

    expect(screen.getByTestId("assignee-picker")).toHaveAttribute("data-team-id", "team-b-id");
    expect(screen.queryByText("Member One")).not.toBeInTheDocument();
  });
});
