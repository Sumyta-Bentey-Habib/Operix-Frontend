import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { useBulkRecipientPreview } from "@/features/tasks/hooks/use-bulk-recipient-preview";
import type { Member } from "@/features/members/types/member.types";
import type { Team } from "@/features/teams/types/team.types";
import type { BulkRecipientPreviewResponse } from "@/features/tasks/types/task.types";
import type { OperixViewer } from "@/types/auth";
import { TASK_CREATE_STRINGS } from "@/utils/task-strings";
import { selectGlideOption } from "@/test/support/ui/glide-select";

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
    counts: {
      admins: counts.admins,
      members: counts.members,
      teamlessMembers: 0,
      eligible: counts.admins + counts.members,
      blocked: 0,
    },
    blocked: [],
    blockedTruncated: false,
  },
  reviewers: [],
  reviewersTruncated: false,
});

const blockedPreview = (blocked = 0): BulkRecipientPreviewResponse => ({
  scope: "GLOBAL",
  team: null,
  eligibility: {
    status: "BLOCKED",
    reason: "NO_ACTIVE_RECIPIENTS",
    counts: { admins: 0, members: 0, teamlessMembers: 0, eligible: 0, blocked },
    blocked: [],
    blockedTruncated: false,
  },
  reviewers: [],
  reviewersTruncated: false,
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

/** Recurrence is a select in UI-TASK-CREATE-C1; the payload contract is unchanged. */
const RECURRENCE_LABELS = {
  NONE: "One-Time Task",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
} as const;

const setRecurrence = (value: "NONE" | "WEEKLY" | "MONTHLY") =>
  selectGlideOption(
    screen.getByRole("combobox", { name: /recurrence schedule/i }),
    RECURRENCE_LABELS[value],
  );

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
    expect(screen.getByText(/open to all active users/i)).toBeInTheDocument();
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
    // The assignee selector is only rendered for Direct Assign; Open Claim shows
    // the compact "no initial assignee" fact instead.
    fireEvent.click(
      screen.getByRole("radio", { name: TASK_CREATE_STRINGS.assignmentStrategy.directAssign }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Select Member One" }));
    expect(
      screen.getByText(/disabled because this global task already has a responsible user/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Assigned global work",
        scope: "GLOBAL",
        assignmentStrategy: "DIRECT_ASSIGN",
        responsibleUserId: "member-1",
        allowSelfClaim: false,
      }),
    );
  });

  it("requires an assignee for Direct Assign", () => {
    const onSubmit = vi.fn();
    render(<TaskForm pending={false} error={null} viewer={superAdmin} onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Direct without assignee" },
    });
    fireEvent.click(screen.getByRole("radio", { name: TASK_CREATE_STRINGS.fields.scopeGlobal }));
    fireEvent.click(
      screen.getByRole("radio", { name: TASK_CREATE_STRINGS.assignmentStrategy.directAssign }),
    );
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText(TASK_CREATE_STRINGS.assignmentStrategy.chooseAssignee),
    ).toBeInTheDocument();
  });

  it("clears the selected assignee when Open Claim is chosen", () => {
    const onSubmit = vi.fn();
    render(<TaskForm pending={false} error={null} viewer={superAdmin} onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Back to open work" },
    });
    fireEvent.click(screen.getByRole("radio", { name: TASK_CREATE_STRINGS.fields.scopeGlobal }));
    fireEvent.click(
      screen.getByRole("radio", { name: TASK_CREATE_STRINGS.assignmentStrategy.directAssign }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Select Member One" }));
    fireEvent.click(
      screen.getByRole("radio", { name: TASK_CREATE_STRINGS.assignmentStrategy.openClaim }),
    );
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    const payload = onSubmit.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload).toMatchObject({
      assignmentStrategy: "OPEN_CLAIM",
      allowSelfClaim: true,
    });
    expect(payload).not.toHaveProperty("responsibleUserId");
  });

  it("disables Open Claim when the Task recurs", () => {
    render(<TaskForm pending={false} error={null} viewer={superAdmin} onSubmit={vi.fn()} />);

    setRecurrence("WEEKLY");

    expect(
      screen.getByRole("radio", { name: TASK_CREATE_STRINGS.assignmentStrategy.openClaim }),
    ).toBeDisabled();
    expect(
      screen.getByText(TASK_CREATE_STRINGS.assignmentStrategy.recurringRequiresDirect),
    ).toBeInTheDocument();
  });
});

describe("TaskForm Everyone authority", () => {
  const scopedAdmin: OperixViewer = {
    userId: "admin-1",
    role: "ADMIN",
    status: "ACTIVE",
    scope: { type: "ADMIN", teamIds: ["team-a-id", "team-b-id"] },
  };

  const memberViewer: OperixViewer = {
    userId: "member-1",
    role: "MEMBER",
    status: "ACTIVE",
    scope: { type: "MEMBER", teamId: "team-a-id" },
  };

  const openAdminEveryoneForm = (onBulkSubmit = vi.fn(), viewer = scopedAdmin) => {
    render(
      <TaskForm
        pending={false}
        error={null}
        viewer={viewer}
        onSubmit={vi.fn()}
        onBulkSubmit={onBulkSubmit}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Everyone" }));
    return onBulkSubmit;
  };

  it("offers Everyone to an Admin but not to a Member", () => {
    const { unmount } = render(
      <TaskForm pending={false} error={null} viewer={scopedAdmin} onSubmit={vi.fn()} />,
    );
    expect(screen.getByRole("radio", { name: "Everyone" })).toBeInTheDocument();
    unmount();

    render(<TaskForm pending={false} error={null} viewer={memberViewer} onSubmit={vi.fn()} />);
    expect(screen.queryByRole("radio", { name: "Everyone" })).not.toBeInTheDocument();
  });

  it("disables and clears recurrence while an Admin uses Everyone", () => {
    render(
      <TaskForm
        pending={false}
        error={null}
        viewer={scopedAdmin}
        onSubmit={vi.fn()}
        onBulkSubmit={vi.fn()}
      />,
    );

    setRecurrence("WEEKLY");
    fireEvent.click(screen.getByRole("radio", { name: "Everyone" }));

    const recurrence = screen.getByRole("combobox", { name: /recurrence schedule/i });
    expect(recurrence).toBeDisabled();
    expect(recurrence).toHaveTextContent("One-Time Task");
    expect(
      screen.getByText(TASK_CREATE_STRINGS.recurrence.notAvailableForAdminEveryone),
    ).toBeInTheDocument();
  });

  it("submits an Admin Everyone batch for an administered Team without recurrence", () => {
    const onBulkSubmit = openAdminEveryoneForm();

    fireEvent.click(screen.getByRole("button", { name: "Select Team A" }));
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Team A daily checks" },
    });
    fireEvent.change(screen.getByLabelText("mock date"), {
      target: { value: "2099-01-01T09:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onBulkSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Team A daily checks",
        scope: "TEAM",
        teamId: "team-a-id",
      }),
    );
    const payload = onBulkSubmit.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty("recurrence");
    expect(payload.scope).not.toBe("GLOBAL");
  }, 60_000);

  it("blocks an Admin Everyone batch for a Team outside their scope", () => {
    const onBulkSubmit = openAdminEveryoneForm(vi.fn(), {
      ...scopedAdmin,
      scope: { type: "ADMIN", teamIds: ["team-a-id"] },
    });

    fireEvent.click(screen.getByRole("button", { name: "Select Team B" }));
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Foreign team batch" },
    });
    fireEvent.change(screen.getByLabelText("mock date"), {
      target: { value: "2099-01-01T09:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onBulkSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText(TASK_CREATE_STRINGS.validation.teamNotAdministered),
    ).toBeInTheDocument();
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
    setRecurrence("WEEKLY");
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
    setRecurrence("WEEKLY");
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
    // The selected member replaces the picker with a compact selected row.
    expect(screen.queryByTestId("assignee-picker")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Select Team B" }));

    expect(screen.getByTestId("assignee-picker")).toHaveAttribute("data-team-id", "team-b-id");
    expect(screen.queryByText("Member One")).not.toBeInTheDocument();
  });
});

describe("TaskForm compact create layout", () => {
  const admin: OperixViewer = {
    userId: "admin-1",
    role: "ADMIN",
    status: "ACTIVE",
    scope: { type: "ADMIN", teamIds: ["team-a-id"] },
  };

  const openForm = () => {
    const onSubmit = vi.fn();
    render(<TaskForm pending={false} error={null} viewer={admin} onSubmit={onSubmit} />);
    return onSubmit;
  };

  it("names the assistant Operix and keeps the AI subtitle", () => {
    openForm();

    expect(
      screen.getByRole("heading", { name: TASK_CREATE_STRINGS.ai.sectionTitle }),
    ).toHaveTextContent("Operix");
    expect(screen.getByText(TASK_CREATE_STRINGS.ai.sectionSubtitle)).toBeVisible();
    expect(screen.getByText(TASK_CREATE_STRINGS.ai.badge)).toBeVisible();
    expect(screen.queryByText("AI Task Copilot")).not.toBeInTheDocument();
    expect(screen.queryByText("Axios")).not.toBeInTheDocument();
  });

  it("renders exactly one set of actions, at the top of the form", () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    render(
      <TaskForm
        pending={false}
        error={null}
        viewer={admin}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    const submits = screen.getAllByRole("button", {
      name: TASK_CREATE_STRINGS.actions.submit,
    });
    expect(submits).toHaveLength(1);
    expect(
      screen.getAllByRole("button", { name: TASK_CREATE_STRINGS.actions.cancel }),
    ).toHaveLength(1);

    // The relocated actions live in the header row; the old bottom bar is gone.
    const actions = document.querySelector("[data-task-actions]");
    const header = document.querySelector("[data-task-header]");
    expect(actions).not.toBeNull();
    expect(header?.contains(actions)).toBe(true);
    expect(document.querySelector("[data-task-footer]")).toBeNull();

    // Moving the bar must not change submission.
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Header action submit" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Select Team A" }));
    fireEvent.click(submits[0]);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Header action submit" }),
    );
  });

  it("keeps the header actions disabled and labelled while submitting", () => {
    render(<TaskForm pending error={null} viewer={admin} onSubmit={vi.fn()} onCancel={vi.fn()} />);

    const submitting = screen.getByRole("button", {
      name: TASK_CREATE_STRINGS.actions.submitting,
    });
    expect(submitting).toBeDisabled();
    expect(submitting).toHaveAttribute("type", "submit");
    expect(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.cancel })).toBeDisabled();
  });

  it("shows the Open Claim fact instead of an assignee selector", () => {
    openForm();

    expect(
      screen.getByText(TASK_CREATE_STRINGS.assignmentStrategy.openClaimNoAssignee),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("assignee-picker")).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("radio", { name: TASK_CREATE_STRINGS.assignmentStrategy.directAssign }),
    );

    expect(screen.getByTestId("assignee-picker")).toBeInTheDocument();
    expect(
      screen.queryByText(TASK_CREATE_STRINGS.assignmentStrategy.openClaimNoAssignee),
    ).not.toBeInTheDocument();
  });

  it("keeps Internal Remarks collapsed until it is opened, then submits the value", () => {
    const onSubmit = openForm();

    expect(screen.queryByPlaceholderText(TASK_CREATE_STRINGS.fields.remarksPlaceholder)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /internal remarks/i }));
    expect(
      screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.remarksPlaceholder),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.remarksPlaceholder),
    ).toHaveFocus();

    fireEvent.change(screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.remarksPlaceholder), {
      target: { value: "Coordinate with QA before release." },
    });
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Cold chain verification" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Select Team A" }));
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ remarks: "Coordinate with QA before release." }),
    );
  });
  it("keeps Remarks expanded once it holds a value so no text can be lost", () => {
    openForm();

    fireEvent.click(screen.getByRole("button", { name: /internal remarks/i }));
    const remarks = screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.remarksPlaceholder);
    fireEvent.change(remarks, { target: { value: "Signed off by QA." } });

    // The collapse control disappears so a hidden value can never be submitted blindly.
    expect(
      screen.queryByRole("button", { name: TASK_CREATE_STRINGS.fields.remarksHide }),
    ).toBeNull();
    expect(remarks).toHaveValue("Signed off by QA.");
  });
});

describe("TaskForm recurring reminder behaviour", () => {
  function renderRecurringForm() {
    const onSubmit = vi.fn();
    const { container } = render(
      <TaskForm pending={false} error={null} viewer={superAdmin} onSubmit={onSubmit} />,
    );
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: "Weekly stock audit" },
    });
    setRecurrence("WEEKLY");
    fireEvent.change(screen.getByLabelText("mock date"), {
      target: { value: "2099-01-01T09:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Select Team A" }));
    fireEvent.click(screen.getByRole("button", { name: "Select Member One" }));
    return { onSubmit, container };
  }

  it("keeps the reminder switch disabled for one-time Tasks", () => {
    render(<TaskForm pending={false} error={null} viewer={superAdmin} onSubmit={vi.fn()} />);

    expect(
      screen.getByRole("checkbox", { name: TASK_CREATE_STRINGS.settings.deadlineReminder }),
    ).toBeDisabled();
  });

  it("explicitly persists disabled recurring reminders as null", () => {
    const { onSubmit } = renderRecurringForm();

    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        recurrence: { frequency: "WEEKLY", reminderLeadMinutes: null },
      }),
    );
  });

  it("enables reminders by clicking the switch track and persists the lead time", () => {
    const { onSubmit, container } = renderRecurringForm();
    const toggle = screen.getByRole("checkbox", {
      name: TASK_CREATE_STRINGS.settings.deadlineReminder,
    });
    expect(toggle).not.toBeChecked();

    const track = container.querySelector(
      'label[for="task-reminder-toggle"] span.relative > span[aria-hidden="true"]:not(.pointer-events-none)',
    );
    fireEvent.click(track!);
    expect(toggle).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        recurrence: { frequency: "WEEKLY", reminderLeadMinutes: 1440 },
      }),
    );
  });
});
