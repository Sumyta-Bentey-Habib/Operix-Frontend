import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { TeamDetails } from "@/features/teams/components/TeamDetails/TeamDetails";
import type { Team } from "@/features/teams/types/team.types";
import type {
  MemberPerformanceSummary,
  TeamMemberPerformanceResponse,
  TeamPerformanceResponse,
} from "@/features/performance/types/performance.types";
import type { KpiWorkspace } from "@/features/performance/api/kpi-workspace.api";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useTeam: vi.fn(),
  useTeamPerformance: vi.fn(),
  useTeamMemberPerformance: vi.fn(),
  useKpiWorkspace: vi.fn(),
  update: vi.fn(),
  reassignAdmin: vi.fn(),
  assignMember: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/teams/hooks/use-team", () => ({
  useTeam: mocks.useTeam,
}));

vi.mock("@/features/performance/hooks/use-team-performance", () => ({
  useTeamPerformance: mocks.useTeamPerformance,
}));

vi.mock("@/features/performance/hooks/use-team-member-performance", () => ({
  useTeamMemberPerformance: mocks.useTeamMemberPerformance,
}));

vi.mock("@/features/performance/hooks/use-kpi-workspace", () => ({
  useKpiWorkspace: mocks.useKpiWorkspace,
}));

vi.mock("@/features/teams/api/team.api", () => ({
  teamApi: {
    update: mocks.update,
    reassignAdmin: mocks.reassignAdmin,
    assignMember: mocks.assignMember,
  },
}));

vi.mock("@/features/teams/components/ReassignAdminDialog", () => ({
  ReassignAdminDialog: ({
    team,
    error,
    onSubmit,
  }: {
    team: Team | null;
    error?: string | null;
    onSubmit: (adminId: string) => void;
  }) =>
    team ? (
      <div role="dialog" aria-label="Reassign Team Admin">
        {error && <p role="alert">{error}</p>}
        <button type="button" onClick={() => onSubmit("admin-2")}>
          Confirm Reassign
        </button>
      </div>
    ) : null,
}));

vi.mock("@/features/teams/components/AssignMemberDialog", () => ({
  AssignMemberDialog: ({
    team,
    error,
    onSubmit,
  }: {
    team: Team | null;
    error?: string | null;
    onSubmit: (memberId: string) => void;
  }) =>
    team ? (
      <div role="dialog" aria-label="Assign Member">
        {error && <p role="alert">{error}</p>}
        <button type="button" onClick={() => onSubmit("member-1")}>
          Confirm Assign
        </button>
      </div>
    ) : null,
}));

const team: Team = {
  id: "team-1",
  name: "Team A",
  adminId: "admin-1",
  createdAt: "2026-08-10T00:00:00.000Z",
  updatedAt: "2026-08-23T00:00:00.000Z",
};

const AS_OF = "2026-12-10T10:00:00.000Z";

const statusCounts = {
  PENDING: 1,
  ASSIGNED: 2,
  IN_PROGRESS: 3,
  SUBMITTED: 1,
  UNDER_REVIEW: 1,
  COMPLETED: 8,
  REVISION_REQUIRED: 1,
  RESUBMITTED: 0,
  CANCELLED: 1,
};

const emptyStatusCounts = Object.fromEntries(
  Object.keys(statusCounts).map((key) => [key, 0]),
) as typeof statusCounts;

const basePerformance = {
  totalTasks: 18,
  eligibleTasks: 17,
  completedTasks: 8,
  cancelledTasks: 1,
  completionRate: 47.06,
  onTimeCompleted: 6,
  lateCompleted: 2,
  completedWithDeadline: 8,
  completedWithoutDeadline: 0,
  onTimeRate: 75,
  revisionCount: 2,
  tasksWithRevision: 1,
  averageCompletionMinutes: 120,
  completionTimeSampleCount: 8,
};

const teamPerformance: TeamPerformanceResponse = {
  team: {
    id: "team-1",
    name: "Team A",
    adminId: "admin-1",
    adminName: "Ayesha Rahman",
    memberCount: 4,
    activeMemberCount: 2,
  },
  performance: basePerformance,
  workload: {
    activeTasks: 9,
    overdueTasks: 2,
    statusCounts,
    activePriorityCounts: { LOW: 2, MEDIUM: 4, HIGH: 2, URGENT: 1 },
  },
  metricContext: { performanceWindow: "ALL_TIME", asOf: AS_OF },
};

const emptyPerformance: TeamPerformanceResponse = {
  ...teamPerformance,
  performance: {
    ...basePerformance,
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

const memberRow = (
  id: string,
  name: string,
  status: MemberPerformanceSummary["member"]["status"] = "ACTIVE",
  designation: string | null = "Executive",
  employeeId: string | null = `EMP-${id}`,
): MemberPerformanceSummary => ({
  member: {
    id,
    name,
    employeeId,
    designation,
    status,
    teamId: "team-1",
    teamName: "Team A",
  },
  performance: {
    ...basePerformance,
    totalTasks: 4,
    eligibleTasks: 4,
    completedTasks: 2,
    completionRate: 50,
  },
  workload: {
    activeTasks: 2,
    overdueTasks: 0,
    statusCounts: { ...emptyStatusCounts, IN_PROGRESS: 1, COMPLETED: 2 },
    activePriorityCounts: { LOW: 1, MEDIUM: 1, HIGH: 0, URGENT: 0 },
  },
});

const membersResponse: TeamMemberPerformanceResponse = {
  teamId: "team-1",
  data: [
    memberRow("m-1", "Neha Zaveri", "ACTIVE", "Manager"),
    memberRow("m-2", "Rakit Das", "ACTIVE", "Senior Executive", "EMP-2"),
    memberRow("m-3", "Javier R.", "INACTIVE", "Executive", null),
    memberRow("m-4", "Nusrat H.", "SUSPENDED", "Executive", "EMP-4"),
  ],
  metricContext: { performanceWindow: "ALL_TIME", asOf: AS_OF },
};

const workspace: KpiWorkspace = {
  period: "2026-12",
  currentPeriod: "2026-12",
  objectives: [
    {
      id: "o-1",
      title: "Clear the Q4 compliance backlog",
      team: { id: "team-1", name: "Team A" },
      eligible: 20,
      completed: 14,
      progress: 70,
    },
    {
      id: "o-2",
      title: "Improve prescription productivity",
      team: { id: "team-1", name: "Team A" },
      eligible: 0,
      completed: 0,
      progress: null,
    },
  ],
  objectivesTruncated: false,
  targets: [],
  monthly: [],
  insights: [],
  recommendations: [],
};

const superAdminViewer = {
  userId: "super-1",
  role: "SUPER_ADMIN",
  status: "ACTIVE",
  scope: { type: "GLOBAL" },
};

const adminViewer = {
  userId: "admin-1",
  role: "ADMIN",
  status: "ACTIVE",
  scope: { type: "ADMIN", teamIds: ["team-1"] },
};

const defaultTeamHook = () => ({
  team,
  loading: false,
  error: null,
  setTeam: vi.fn(),
  refresh: vi.fn(),
});
const defaultPerformanceHook = () => ({
  data: teamPerformance,
  loading: false,
  error: null,
  refresh: vi.fn(),
});
const defaultMembersHook = () => ({
  data: membersResponse,
  loading: false,
  error: null,
  refresh: vi.fn(),
});
const defaultWorkspaceHook = () => ({
  data: workspace,
  loading: false,
  error: null,
  refresh: vi.fn(),
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
  mocks.useTeam.mockReturnValue(defaultTeamHook());
  mocks.useTeamPerformance.mockReturnValue(defaultPerformanceHook());
  mocks.useTeamMemberPerformance.mockReturnValue(defaultMembersHook());
  mocks.useKpiWorkspace.mockReturnValue(defaultWorkspaceHook());
});

describe("TeamDetails", () => {
  it("renders privacy safe not found state", () => {
    mocks.useAuth.mockReturnValue({ viewer: adminViewer });
    mocks.useTeam.mockReturnValue({
      ...defaultTeamHook(),
      team: null,
      error: new OperixApiError("Team not found.", {
        status: 404,
        code: "TEAM_NOT_FOUND",
      }),
    });

    render(<TeamDetails teamId="team-1" />);

    expect(screen.getByRole("alert")).toHaveTextContent("Team unavailable");
    expect(screen.getByRole("alert")).not.toHaveTextContent("another Admin");
  });

  it("renders real Team identity, all-time metrics, complete membership and the KPI link", () => {
    render(<TeamDetails teamId="team-1" />);

    expect(screen.getByRole("heading", { level: 1, name: "Team A" })).toBeInTheDocument();
    expect(screen.getByText("Admin Ayesha Rahman")).toBeInTheDocument();
    expect(screen.getByText("4 members")).toBeInTheDocument();

    expect(document.querySelector("[data-team-metric='totalTasks']")).toHaveTextContent("18");
    expect(document.querySelector("[data-team-metric='completed']")).toHaveTextContent("8");
    expect(document.querySelector("[data-team-metric='inProgress']")).toHaveTextContent("3");
    expect(document.querySelector("[data-team-metric='overdue']")).toHaveTextContent("2");

    expect(screen.getByText("All Time")).toBeInTheDocument();
    expect(screen.queryByText(/This Month/i)).not.toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Team Members (4)" })).toBeInTheDocument();
    const rows = document.querySelectorAll("[data-team-member-row]");
    expect(rows).toHaveLength(4);
    const membersRegion = screen.getByRole("region", { name: "Team members list" });
    expect(membersRegion).toHaveAttribute("tabindex", "0");
    expect(within(membersRegion as HTMLElement).getByText("Neha Zaveri")).toBeInTheDocument();
    expect(within(membersRegion as HTMLElement).getByText("Rakit Das")).toBeInTheDocument();
    expect(within(membersRegion as HTMLElement).getByText("Javier R.")).toBeInTheDocument();
    expect(within(membersRegion as HTMLElement).getByText("Nusrat H.")).toBeInTheDocument();
    expect(within(membersRegion as HTMLElement).getByText("Inactive")).toBeInTheDocument();
    expect(within(membersRegion as HTMLElement).getByText("Suspended")).toBeInTheDocument();
    expect(
      within(membersRegion as HTMLElement).getAllByRole("link", { name: "View" })[0],
    ).toHaveAttribute("href", "/members/m-1");
    // Ordinary rows are Members; Team Admin is never merged into the roster.
    rows.forEach((row) => {
      expect(within(row as HTMLElement).getByText("Member")).toBeInTheDocument();
    });
    expect(within(membersRegion as HTMLElement).queryByText("Team Lead")).not.toBeInTheDocument();

    expect(screen.getByText("All 4 assigned Team members listed.")).toBeInTheDocument();
    expect(screen.getByText("Team Admin", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByText("Responsible Team Admin")).toBeInTheDocument();

    expect(screen.getByText("Clear the Q4 compliance backlog")).toBeInTheDocument();
    expect(screen.getByText("14/20 · 70%")).toBeInTheDocument();
    expect(screen.getByText("0/0 · —")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Team KPIs" })).toHaveAttribute(
      "href",
      "/kpi/teams/team-1",
    );
    expect(screen.getByRole("link", { name: "Members (4)" })).toHaveAttribute(
      "href",
      "#team-members",
    );
    expect(screen.getByRole("link", { name: "Back to Teams" })).toHaveAttribute("href", "/teams");
    expect(screen.queryByRole("heading", { name: "Recent Activity" })).not.toBeInTheDocument();
  });

  it("shows management actions only to SUPER_ADMIN and keeps ADMIN read-only", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    const { unmount } = render(<TeamDetails teamId="team-1" />);

    expect(screen.getByRole("button", { name: "Edit Team" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Reassign Admin" })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Assign Member" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Member" })).toBeInTheDocument();
    unmount();

    mocks.useAuth.mockReturnValue({ viewer: adminViewer });
    render(<TeamDetails teamId="team-1" />);

    expect(screen.queryByRole("button", { name: "Edit Team" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reassign Admin" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Assign Member" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Member" })).not.toBeInTheDocument();
    expect(screen.getByText("Only Super Admins can reassign the Team Admin.")).toBeInTheDocument();
    // The Admin still sees the real Team Admin and roster.
    expect(screen.getAllByText("Ayesha Rahman").length).toBeGreaterThanOrEqual(2);
    expect(document.querySelectorAll("[data-team-member-row]")).toHaveLength(4);
  });

  it("keeps the structure and absence markers while supporting reads load", () => {
    mocks.useTeamPerformance.mockReturnValue({
      ...defaultPerformanceHook(),
      data: null,
      loading: true,
    });
    mocks.useTeamMemberPerformance.mockReturnValue({
      ...defaultMembersHook(),
      data: null,
      loading: true,
    });
    mocks.useKpiWorkspace.mockReturnValue({
      ...defaultWorkspaceHook(),
      data: null,
      loading: true,
    });

    render(<TeamDetails teamId="team-1" />);

    expect(screen.getByRole("heading", { level: 1, name: "Team A" })).toBeInTheDocument();
    expect(document.querySelectorAll("[data-team-metric]")).toHaveLength(4);
    expect(document.querySelector("[data-team-metric='totalTasks']")).toHaveTextContent("—");
    expect(screen.getByText("Loading summary…")).toBeInTheDocument();
    expect(screen.getByText("Loading members…")).toBeInTheDocument();
    expect(screen.getByText("Loading performance…")).toBeInTheDocument();
    expect(screen.getByText("Loading Team Admin…")).toBeInTheDocument();
    expect(screen.getByText("Loading objectives…")).toBeInTheDocument();
  });

  it("isolates a performance read failure and retries only that read", () => {
    const performanceHook = {
      ...defaultPerformanceHook(),
      data: null,
      error: new Error("boom"),
      refresh: vi.fn(),
    };
    mocks.useTeamPerformance.mockReturnValue(performanceHook);

    render(<TeamDetails teamId="team-1" />);

    expect(screen.getByText("Task metrics are unavailable right now.")).toBeInTheDocument();
    expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(3);
    expect(document.querySelector("[data-team-metric='totalTasks']")).toHaveTextContent("—");
    expect(screen.getByText("Team performance is unavailable right now.")).toBeInTheDocument();
    expect(screen.getByText("Team Admin details are unavailable right now.")).toBeInTheDocument();
    // Other supporting reads still render normally.
    expect(screen.getByText("Neha Zaveri")).toBeInTheDocument();
    expect(screen.getByText("Clear the Q4 compliance backlog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry summary" }));
    expect(performanceHook.refresh).toHaveBeenCalledOnce();
  });

  it("isolates a member read failure to the members panel", () => {
    const membersHook = {
      ...defaultMembersHook(),
      data: null,
      error: new Error("boom"),
      refresh: vi.fn(),
    };
    mocks.useTeamMemberPerformance.mockReturnValue(membersHook);

    render(<TeamDetails teamId="team-1" />);

    expect(screen.getByText("Team members are unavailable right now.")).toBeInTheDocument();
    expect(document.querySelector("[data-team-metric='totalTasks']")).toHaveTextContent("18");
    expect(screen.getByText("Clear the Q4 compliance backlog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(membersHook.refresh).toHaveBeenCalledOnce();
  });

  it("isolates an objectives read failure to the objectives panel", () => {
    const workspaceHook = {
      ...defaultWorkspaceHook(),
      data: null,
      error: new Error("boom"),
      refresh: vi.fn(),
    };
    mocks.useKpiWorkspace.mockReturnValue(workspaceHook);

    render(<TeamDetails teamId="team-1" />);

    expect(screen.getByText("Objectives are unavailable right now.")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-team-member-row]")).toHaveLength(4);

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(workspaceHook.refresh).toHaveBeenCalledOnce();
  });

  it("shows a real zero-member empty state when the Team has no members", () => {
    mocks.useTeamPerformance.mockReturnValue({
      ...defaultPerformanceHook(),
      data: {
        ...emptyPerformance,
        team: { ...emptyPerformance.team, memberCount: 0, activeMemberCount: 0 },
      },
    });
    mocks.useTeamMemberPerformance.mockReturnValue({
      ...defaultMembersHook(),
      data: { ...membersResponse, data: [] },
    });

    render(<TeamDetails teamId="team-1" />);

    expect(screen.getByRole("heading", { name: "Team Members (0)" })).toBeInTheDocument();
    expect(screen.getByText("No members are assigned to this Team yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Members (0)" })).toHaveAttribute(
      "href",
      "#team-members",
    );
  });

  it("reports a mismatch between the aggregate count and returned rows", () => {
    mocks.useTeamMemberPerformance.mockReturnValue({
      ...defaultMembersHook(),
      data: { ...membersResponse, data: membersResponse.data.slice(0, 2) },
    });

    render(<TeamDetails teamId="team-1" />);

    expect(screen.getByText("Showing 2 of 4 members.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Team Members (4)" })).toBeInTheDocument();
  });

  it("renders a large complete membership inside the accessible scroll region", () => {
    const manyMembers = Array.from({ length: 32 }, (_, index) =>
      memberRow(`m-${index + 1}`, `Member ${index + 1}`),
    );
    mocks.useTeamPerformance.mockReturnValue({
      ...defaultPerformanceHook(),
      data: {
        ...teamPerformance,
        team: { ...teamPerformance.team, memberCount: manyMembers.length },
      },
    });
    mocks.useTeamMemberPerformance.mockReturnValue({
      ...defaultMembersHook(),
      data: { ...membersResponse, data: manyMembers },
    });

    render(<TeamDetails teamId="team-1" />);

    expect(document.querySelectorAll("[data-team-member-row]")).toHaveLength(32);
    expect(screen.getByText("Member 32")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Team members list" })).toHaveAttribute(
      "tabindex",
      "0",
    );
  });

  it("renames Team and avoids unchanged PATCH through disabled save", () => {
    render(<TeamDetails teamId="team-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Team" }));
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("handles reassignment conflicts and refreshes the Team summary on success", async () => {
    mocks.reassignAdmin.mockRejectedValueOnce(
      new OperixApiError("Already assigned", {
        status: 409,
        code: "TEAM_ALREADY_ASSIGNED_TO_ADMIN",
      }),
    );

    render(<TeamDetails teamId="team-1" />);

    fireEvent.click(screen.getAllByRole("button", { name: "Reassign Admin" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Confirm Reassign" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("already assigned"));
  });

  it("refreshes the summary after a successful reassignment", async () => {
    const performanceHook = defaultPerformanceHook();
    const teamHook = defaultTeamHook();
    mocks.useTeamPerformance.mockReturnValue(performanceHook);
    mocks.useTeam.mockReturnValue(teamHook);
    mocks.reassignAdmin.mockResolvedValueOnce({ ...team, adminId: "admin-2" });

    render(<TeamDetails teamId="team-1" />);

    fireEvent.click(screen.getAllByRole("button", { name: "Reassign Admin" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Confirm Reassign" }));

    await waitFor(() =>
      expect(mocks.reassignAdmin).toHaveBeenCalledWith("team-1", { adminId: "admin-2" }),
    );
    expect(teamHook.setTeam).toHaveBeenCalledWith({ ...team, adminId: "admin-2" });
    expect(performanceHook.refresh).toHaveBeenCalledOnce();
  });

  it("handles assignment already assigned conflict", async () => {
    mocks.assignMember.mockRejectedValueOnce(
      new OperixApiError("Already assigned", {
        status: 409,
        code: "MEMBER_ALREADY_ASSIGNED",
      }),
    );

    render(<TeamDetails teamId="team-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Assign Member" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Assign" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Use Transfer"));
    expect(mocks.assignMember).toHaveBeenCalledTimes(1);
  });

  it("refreshes Team summary and membership after a successful assignment", async () => {
    const performanceHook = defaultPerformanceHook();
    const membersHook = defaultMembersHook();
    const teamHook = defaultTeamHook();
    mocks.useTeamPerformance.mockReturnValue(performanceHook);
    mocks.useTeamMemberPerformance.mockReturnValue(membersHook);
    mocks.useTeam.mockReturnValue(teamHook);
    mocks.assignMember.mockResolvedValueOnce(team);

    render(<TeamDetails teamId="team-1" />);

    fireEvent.click(screen.getByRole("button", { name: "Add Member" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Assign" }));

    await waitFor(() =>
      expect(mocks.assignMember).toHaveBeenCalledWith("team-1", { memberId: "member-1" }),
    );
    expect(teamHook.setTeam).toHaveBeenCalledWith(team);
    expect(performanceHook.refresh).toHaveBeenCalledOnce();
    expect(membersHook.refresh).toHaveBeenCalledOnce();
  });
});
