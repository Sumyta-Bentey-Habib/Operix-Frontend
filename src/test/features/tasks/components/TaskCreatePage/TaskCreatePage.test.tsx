import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { OperixApiError } from "@/lib/api";
import { TASK_CREATE_STRINGS } from "@/utils/task-strings";
import { TaskCreatePage } from "@/features/tasks/components/TaskCreatePage";
import { taskApi } from "@/features/tasks/api/task.api";
import type { Team } from "@/features/teams";
import type { OperixViewer } from "@/types/auth";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const mockReplace = vi.fn();
const mockPush = vi.fn();
let mockViewer: OperixViewer | null = null;

vi.mock("@/context/AuthContext", () => ({
  useOptionalAuth: () => ({ viewer: mockViewer }),
  useAuth: () => ({ viewer: mockViewer }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
  }),
}));

const mockTeam: Team = {
  id: "team-123",
  name: "Engineering Alpha",
  adminId: "adm-1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

vi.mock("@/features/tasks/components/TaskTeamPicker", () => ({
  TaskTeamPicker: ({
    onSelect,
    selectedTeam,
  }: {
    onSelect: (team: Team) => void;
    selectedTeam?: Team | null;
  }) => (
    <div>
      <span data-testid="selected-team">{selectedTeam?.name ?? "No team selected"}</span>
      <button type="button" onClick={() => onSelect(mockTeam)}>
        Select Team Alpha
      </button>
    </div>
  ),
}));

describe("TaskCreatePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders breadcrumbs, headers, and the three workspace sections", () => {
    render(<TaskCreatePage />);

    expect(
      screen.getByRole("link", { name: TASK_CREATE_STRINGS.breadcrumbs.dashboard }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: TASK_CREATE_STRINGS.breadcrumbs.tasks }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(TASK_CREATE_STRINGS.breadcrumbs.current, { selector: "nav span" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: TASK_CREATE_STRINGS.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(TASK_CREATE_STRINGS.sections.taskDetails)).toBeInTheDocument();
    expect(screen.getByText(TASK_CREATE_STRINGS.sections.assignmentOwnership)).toBeInTheDocument();
    expect(screen.getByText(TASK_CREATE_STRINGS.sections.timelinePriority)).toBeInTheDocument();
    expect(screen.getByText(TASK_CREATE_STRINGS.summary.title)).toBeInTheDocument();
    expect(screen.getByText(TASK_CREATE_STRINGS.settings.title)).toBeInTheDocument();
  });

  it("validates that title is required", async () => {
    render(<TaskCreatePage />);

    const submitBtn = screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit });
    fireEvent.click(submitBtn);

    expect(
      await screen.findByText(TASK_CREATE_STRINGS.validation.titleRequired),
    ).toBeInTheDocument();
  });

  it("validates that team selection is required", async () => {
    render(<TaskCreatePage />);

    const titleInput = screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.titlePlaceholder);
    fireEvent.change(titleInput, { target: { value: "Implement new feature" } });

    const submitBtn = screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit });
    fireEvent.click(submitBtn);

    expect(
      await screen.findByText(TASK_CREATE_STRINGS.validation.teamRequired),
    ).toBeInTheDocument();
  });

  it("allows selecting priority and submits successfully when valid", async () => {
    vi.spyOn(taskApi, "create").mockResolvedValueOnce({
      id: "task-999",
      referenceCode: "TSK-0999",
      title: "Implement new feature",
      description: "Feature details",
      remarks: "Important notes",
      priority: "HIGH",
      status: "PENDING",
      dueAt: null,
      startedAt: null,
      completedAt: null,
      cancelledAt: null,
      teamId: "team-123",
      categoryId: null,
      createdById: "admin-1",
      createdAt: "2026-09-05T00:00:00.000Z",
      updatedAt: "2026-09-05T00:00:00.000Z",
      isOverdue: false,
    });

    render(<TaskCreatePage />);

    const titleInput = screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.titlePlaceholder);
    fireEvent.change(titleInput, { target: { value: "Implement new feature" } });

    const descInput = screen.getByPlaceholderText(
      TASK_CREATE_STRINGS.fields.descriptionPlaceholder,
    );
    fireEvent.change(descInput, { target: { value: "Feature details" } });

    // Internal Remarks is optional, so the field starts collapsed.
    fireEvent.click(screen.getByRole("button", { name: /internal remarks/i }));
    const remarksInput = screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.remarksPlaceholder);
    fireEvent.change(remarksInput, { target: { value: "Important notes" } });

    // Select Priority: HIGH
    selectGlideOption(
      screen.getByRole("combobox", { name: /priority level/i }),
      TASK_CREATE_STRINGS.priorities.HIGH.label,
    );

    // Select Team
    const selectTeamBtn = screen.getByText("Select Team Alpha");
    fireEvent.click(selectTeamBtn);

    // Submit
    const submitBtn = screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(taskApi.create).toHaveBeenCalledWith({
        title: "Implement new feature",
        description: "Feature details",
        remarks: "Important notes",
        priority: "HIGH",
        scope: "TEAM",
        teamId: "team-123",
        completionMode: "REVIEW_REQUIRED",
        assignmentStrategy: "OPEN_CLAIM",
        allowSelfClaim: true,
      });
      expect(mockReplace).toHaveBeenCalledWith("/tasks/task-999");
    });
  });

  it("navigates back to tasks list when cancel is clicked", () => {
    render(<TaskCreatePage />);

    const cancelBtn = screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.cancel });
    fireEvent.click(cancelBtn);

    expect(mockPush).toHaveBeenCalledWith("/tasks");
  });

  it("allows selecting due date via DateTimePicker and submits with dueAt", async () => {
    vi.spyOn(taskApi, "create").mockResolvedValueOnce({
      id: "task-1000",
      referenceCode: "TSK-1000",
      title: "Deploy release v2",
      description: null,
      remarks: null,
      priority: "MEDIUM",
      status: "PENDING",
      dueAt: "2026-09-10T17:00:00.000Z",
      startedAt: null,
      completedAt: null,
      cancelledAt: null,
      teamId: "team-123",
      categoryId: null,
      createdById: "admin-1",
      createdAt: "2026-09-05T00:00:00.000Z",
      updatedAt: "2026-09-05T00:00:00.000Z",
      isOverdue: false,
    });

    render(<TaskCreatePage />);

    const titleInput = screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.titlePlaceholder);
    fireEvent.change(titleInput, { target: { value: "Deploy release v2" } });

    const selectTeamBtn = screen.getByText("Select Team Alpha");
    fireEvent.click(selectTeamBtn);

    const dateTrigger = screen.getByRole("button", {
      name: new RegExp(TASK_CREATE_STRINGS.fields.dueAtAriaLabel, "i"),
    });
    fireEvent.click(dateTrigger);

    const presetBtn = screen.getByRole("button", {
      name: TASK_CREATE_STRINGS.dateTimePicker.presets.todayEod,
    });
    fireEvent.click(presetBtn);

    const submitBtn = screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(taskApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Deploy release v2",
          scope: "TEAM",
          teamId: "team-123",
          dueAt: expect.any(String),
        }),
      );
      expect(mockReplace).toHaveBeenCalledWith("/tasks/task-1000");
    });
  });

  it("allows SUPER_ADMIN to create a global task without a team", async () => {
    mockViewer = {
      userId: "super-1",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      scope: { type: "GLOBAL" },
    };

    vi.spyOn(taskApi, "create").mockResolvedValueOnce({
      id: "task-global-1",
      referenceCode: "TSK-G001",
      title: "Organization policy update",
      description: "Applies to everyone",
      remarks: null,
      priority: "HIGH",
      status: "PENDING",
      scope: "GLOBAL",
      dueAt: null,
      startedAt: null,
      completedAt: null,
      cancelledAt: null,
      teamId: null,
      categoryId: null,
      createdById: "super-1",
      createdAt: "2026-09-12T00:00:00.000Z",
      updatedAt: "2026-09-12T00:00:00.000Z",
      isOverdue: false,
    });

    render(<TaskCreatePage />);

    // Super Admin should see the scope selector
    expect(screen.getByText(TASK_CREATE_STRINGS.fields.scopeLabel)).toBeInTheDocument();

    // Switch to Global Task
    const globalScopeBtn = screen.getByRole("radio", {
      name: TASK_CREATE_STRINGS.fields.scopeGlobal,
    });
    fireEvent.click(globalScopeBtn);

    // Verify team not required notice is displayed and team picker is hidden
    expect(
      screen.getByText(TASK_CREATE_STRINGS.fields.teamNotRequiredForGlobal),
    ).toBeInTheDocument();
    expect(screen.queryByText("Select Team Alpha")).not.toBeInTheDocument();

    // Enter title & description
    const titleInput = screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.titlePlaceholder);
    fireEvent.change(titleInput, { target: { value: "Organization policy update" } });

    const descInput = screen.getByPlaceholderText(
      TASK_CREATE_STRINGS.fields.descriptionPlaceholder,
    );
    fireEvent.change(descInput, { target: { value: "Applies to everyone" } });

    // Select Priority: HIGH
    selectGlideOption(
      screen.getByRole("combobox", { name: /priority level/i }),
      TASK_CREATE_STRINGS.priorities.HIGH.label,
    );

    // Toggle broadcast distribution checkbox
    const notifyCheckbox = screen.getByRole("checkbox", {
      name: TASK_CREATE_STRINGS.fields.distributionNotifyAll,
    });
    fireEvent.click(notifyCheckbox);

    // Submit without selecting any team!
    const submitBtn = screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(taskApi.create).toHaveBeenCalledWith({
        title: "Organization policy update",
        description: "Applies to everyone",
        priority: "HIGH",
        scope: "GLOBAL",
        completionMode: "DIRECT",
        assignmentStrategy: "OPEN_CLAIM",
        allowSelfClaim: true,
        distribution: { notifyAll: true },
      });
      expect(mockReplace).toHaveBeenCalledWith("/tasks/task-global-1");
    });
  });

  it("shows actionable recipient guidance when the eligible-looking batch is rejected", async () => {
    mockViewer = {
      userId: "super-1",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      scope: { type: "GLOBAL" },
    };

    vi.spyOn(taskApi, "previewBulkRecipients").mockResolvedValue({
      scope: "GLOBAL",
      team: null,
      eligibility: {
        status: "ELIGIBLE",
        reason: null,
        counts: { admins: 1, members: 3, teamlessMembers: 0, eligible: 4, blocked: 0 },
        blocked: [],
        blockedTruncated: false,
      },
      reviewers: [],
      reviewersTruncated: false,
    });
    vi.spyOn(taskApi, "createBulk").mockRejectedValue(
      new OperixApiError("Every active Member must have an active Team Admin reviewer.", {
        status: 409,
        code: "TASK_NOT_ASSIGNABLE",
        details: {
          scope: "GLOBAL",
          reason: "MEMBER_WITHOUT_ACTIVE_REVIEWER",
          teamId: null,
          counts: { admins: 1, members: 3, teamlessMembers: 0, eligible: 1, blocked: 2 },
          blocked: [
            { id: "member-1", reason: "NO_TEAM_MEMBERSHIP", teamId: null },
            { id: "member-2", reason: "TEAM_ADMIN_INACTIVE", teamId: "team-1" },
          ],
          blockedTruncated: false,
        },
      }),
    );

    render(<TaskCreatePage />);

    fireEvent.click(screen.getByRole("radio", { name: "Everyone" }));
    fireEvent.click(screen.getByRole("radio", { name: "Global" }));
    fireEvent.change(screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.titlePlaceholder), {
      target: { value: "Weekly compliance review" },
    });

    const dateTrigger = screen.getByRole("button", {
      name: new RegExp(TASK_CREATE_STRINGS.fields.dueAtAriaLabel, "i"),
    });
    fireEvent.click(dateTrigger);
    fireEvent.click(
      screen.getByRole("button", {
        name: TASK_CREATE_STRINGS.dateTimePicker.presets.todayEod,
      }),
    );

    await waitFor(() => {
      expect(screen.getByText("Recipients ready")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));

    await waitFor(() => {
      expect(taskApi.createBulk).toHaveBeenCalled();
    });
    expect(
      await screen.findByText(/2 active Members have no eligible reviewer/),
    ).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("reuses one stable bulk idempotency key for the same payload on retry", async () => {
    mockViewer = {
      userId: "super-1",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      scope: { type: "GLOBAL" },
    };
    vi.spyOn(taskApi, "previewBulkRecipients").mockResolvedValue({
      scope: "GLOBAL",
      recipientMode: "EVERYONE",
      team: null,
      eligibility: {
        status: "ELIGIBLE",
        reason: null,
        counts: { admins: 1, members: 1, teamlessMembers: 0, eligible: 2, blocked: 0 },
        blocked: [],
        blockedTruncated: false,
      },
      recipients: [],
      recipientsTruncated: false,
      reviewers: [],
      reviewersTruncated: false,
    });
    const createBulk = vi.spyOn(taskApi, "createBulk").mockResolvedValue({
      batchId: "batch-1",
      recipients: { total: 2, admins: 1, members: 1 },
      createdTasks: 2,
    });

    render(<TaskCreatePage />);
    fireEvent.click(screen.getByRole("radio", { name: "Everyone" }));
    fireEvent.click(screen.getByRole("radio", { name: "Global" }));
    fireEvent.change(screen.getByPlaceholderText(TASK_CREATE_STRINGS.fields.titlePlaceholder), {
      target: { value: "Weekly compliance review" },
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: new RegExp(TASK_CREATE_STRINGS.fields.dueAtAriaLabel, "i"),
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: TASK_CREATE_STRINGS.dateTimePicker.presets.todayEod,
      }),
    );
    await waitFor(() => expect(screen.getByText("Recipients ready")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));
    await waitFor(() => expect(createBulk).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: TASK_CREATE_STRINGS.actions.submit }));
    await waitFor(() => expect(createBulk).toHaveBeenCalledTimes(2));

    const firstPayload = createBulk.mock.calls[0]?.[0];
    const secondPayload = createBulk.mock.calls[1]?.[0];
    expect(firstPayload?.idempotencyKey).toMatch(/^bulk-[0-9a-f]{16}$/);
    expect(secondPayload?.idempotencyKey).toBe(firstPayload?.idempotencyKey);
  });
});
