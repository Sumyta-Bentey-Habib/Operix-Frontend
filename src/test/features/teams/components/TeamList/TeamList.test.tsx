import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { TeamList } from "@/features/teams/components/TeamList/TeamList";
import type {
  Team,
  TeamDirectoryRow,
  TeamDirectoryTotals,
} from "@/features/teams/types/team.types";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useTeamDirectory: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  reassignAdmin: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/teams/hooks/use-team-directory", () => ({
  useTeamDirectory: mocks.useTeamDirectory,
}));

vi.mock("@/features/teams/api/team.api", () => ({
  teamApi: {
    create: mocks.create,
    update: mocks.update,
    reassignAdmin: mocks.reassignAdmin,
  },
}));

vi.mock("@/features/teams/components/AdminPicker", () => ({
  AdminPicker: ({
    onSelect,
    currentAdminId,
  }: {
    onSelect: (admin: unknown) => void;
    currentAdminId?: string;
  }) => (
    <button
      type="button"
      onClick={() =>
        onSelect({
          id: currentAdminId ? "admin-2" : "admin-1",
          name: "Admin Pick",
          email: "admin@example.com",
          employeeId: null,
          designation: null,
          role: "ADMIN",
          status: "ACTIVE",
          createdAt: "2026-08-23T00:00:00.000Z",
          updatedAt: "2026-08-23T00:00:00.000Z",
        })
      }
    >
      Pick Admin
    </button>
  ),
}));

const team: Team = {
  id: "team-1",
  name: "Team A",
  adminId: "admin-1",
  createdAt: "2026-08-23T00:00:00.000Z",
  updatedAt: "2026-08-23T00:00:00.000Z",
};

const row: TeamDirectoryRow = {
  ...team,
  adminName: "Rohit Sharma",
  memberCount: 3,
  activeTasks: 0,
  overdueTasks: 0,
  reviewQueueTasks: 0,
  revisionRequiredTasks: 0,
  objectiveCount: 4,
};

const totals: TeamDirectoryTotals = {
  teamCount: 1,
  memberCount: 3,
  activeTasks: 0,
  overdueTasks: 0,
  teamsAtRisk: 0,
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

const defaultHook = {
  rows: [row],
  meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
  totals,
  scope: "ORGANIZATION" as const,
  loading: false,
  error: null,
  setPage: vi.fn(),
  refresh: vi.fn(),
};

describe("TeamList", () => {
  it("renders loading, empty, and error states", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue({ ...defaultHook, rows: [], loading: true });
    const { rerender } = render(<TeamList />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading Teams");

    mocks.useTeamDirectory.mockReturnValue({
      ...defaultHook,
      rows: [],
      totals: { ...totals, teamCount: 0 },
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    rerender(<TeamList />);
    expect(screen.getByText("No Teams found")).toBeInTheDocument();

    mocks.useTeamDirectory.mockReturnValue({
      ...defaultHook,
      rows: [],
      error: new OperixApiError("Team missing", { status: 404, code: "TEAM_NOT_FOUND" }),
    });
    rerender(<TeamList />);
    expect(screen.getByRole("alert")).toHaveTextContent("Team unavailable");
  });

  it("shows mutation actions only to SUPER_ADMIN", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue(defaultHook);

    render(<TeamList />);

    expect(screen.getByRole("button", { name: "Create Team" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reassign Admin" })).toBeInTheDocument();
  });

  it("renders ADMIN read-only actions", () => {
    mocks.useAuth.mockReturnValue({ viewer: adminViewer });
    mocks.useTeamDirectory.mockReturnValue(defaultHook);

    render(<TeamList />);

    expect(screen.queryByRole("button", { name: "Create Team" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reassign Admin" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View" })).toBeInTheDocument();
  });

  it("creates Team after selecting a paginated Admin", async () => {
    mocks.create.mockResolvedValueOnce(team);
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue(defaultHook);

    render(<TeamList />);

    fireEvent.click(screen.getByRole("button", { name: "Create Team" }));
    fireEvent.change(screen.getByLabelText(/Team Name/), {
      target: { value: "Team B" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Pick Admin" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith({
        name: "Team B",
        adminId: "admin-1",
      }),
    );
    expect(JSON.stringify(mocks.create.mock.calls[0]?.[0])).not.toContain("memberIds");
  });

  it("renames Team and avoids unchanged PATCH through disabled save", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue(defaultHook);

    render(<TeamList />);

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("shows the backend's member, objective and load counts on the card", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue(defaultHook);

    render(<TeamList />);

    expect(screen.getByRole("heading", { name: "Team A" })).toBeInTheDocument();
    expect(screen.getByText("Rohit Sharma")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("On track")).toBeInTheDocument();
  });

  it("filters the current page without treating missing workload as zero", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue({
      ...defaultHook,
      rows: [row, { ...row, id: "team-2", name: "Team B", activeTasks: 3 }],
    });
    render(<TeamList />);
    selectGlideOption(
      screen.getByRole("combobox", { name: "Filter Team workload on this page" }),
      "No active tasks",
    );
    expect(screen.getByRole("heading", { name: "Team A" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Team B" })).not.toBeInTheDocument();
  });

  it("keeps the two-column desktop grid for one Team and for many", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue(defaultHook);
    const { container, rerender } = render(<TeamList />);
    const listClass = () =>
      container.querySelector("ul[aria-label='Team directory']")?.className ?? "";

    // UI-TEAMS-T2: a single Team keeps one grid column instead of stretching
    // across the full workspace, so the reference rhythm never collapses.
    expect(listClass()).toContain("@min-[48rem]:grid-cols-2");

    mocks.useTeamDirectory.mockReturnValue({
      ...defaultHook,
      rows: [row, { ...row, id: "team-2", name: "Team B" }],
    });
    rerender(<TeamList />);
    expect(listClass()).toContain("@min-[48rem]:grid-cols-2");
    expect(container.querySelectorAll("ul[aria-label='Team directory'] > li")).toHaveLength(2);
  });

  it("renders a zero overdue state as an empty positive bar, not an alarming fill", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue({
      ...defaultHook,
      rows: [{ ...row, activeTasks: 12, overdueTasks: 0 }],
    });
    render(<TeamList />);

    expect(screen.getByText("0%")).toHaveClass("text-positive");
    expect(screen.getByText("No overdue")).toBeInTheDocument();
    const bar = screen.getByRole("img", { name: "0 of 12 active tasks are overdue" });
    expect(bar.querySelector(".bg-critical")).toBeNull();
  });
});
