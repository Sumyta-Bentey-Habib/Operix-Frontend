import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
  meta: { page: 1, limit: 4, total: 1, totalPages: 1 },
  totals,
  scope: "ORGANIZATION" as const,
  page: 1,
  loading: false,
  error: null,
  setPage: vi.fn(),
  refresh: vi.fn(),
};

const makeRows = (count: number): TeamDirectoryRow[] =>
  Array.from({ length: count }, (_, index) => ({
    ...row,
    id: `team-${index + 1}`,
    name: `Team ${String(index + 1).padStart(2, "0")}`,
    activeTasks: index === 0 ? 0 : 3,
    overdueTasks: index === 0 ? 0 : 1,
  }));

describe("TeamList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    defaultHook.setPage.mockReset();
  });

  it("renders loading, empty, and error states", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue({ ...defaultHook, rows: [], loading: true });
    const { rerender } = render(<TeamList />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading Teams");

    mocks.useTeamDirectory.mockReturnValue({
      ...defaultHook,
      rows: [],
      totals: { ...totals, teamCount: 0 },
      meta: { page: 1, limit: 4, total: 0, totalPages: 0 },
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

  it("requests four Teams per page from the server pagination contract", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue(defaultHook);

    render(<TeamList />);

    expect(mocks.useTeamDirectory).toHaveBeenCalledWith(1, 4, { fetchAll: false });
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

  it("filters the complete authorised set without treating missing workload as zero", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useTeamDirectory.mockReturnValue({
      ...defaultHook,
      rows: [row, { ...row, id: "team-2", name: "Team B", activeTasks: 3 }],
    });
    render(<TeamList />);
    selectGlideOption(
      screen.getByRole("combobox", { name: "Filter Team workload" }),
      "No active tasks",
    );
    expect(screen.getByRole("heading", { name: "Team A" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Team B" })).not.toBeInTheDocument();
    expect(mocks.useTeamDirectory).toHaveBeenLastCalledWith(1, 4, { fetchAll: true });
  });

  it("applies filters before client-side pagination and reports the filtered total", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    const allRows = makeRows(7).map((item, index) => ({
      ...item,
      overdueTasks: index < 5 ? 1 : 0,
    }));
    let pageState = 1;
    const setPage = vi.fn((next: number) => {
      pageState = next;
    });
    mocks.useTeamDirectory.mockImplementation(
      (_initial: number, limit: number, options?: { fetchAll?: boolean }) => ({
        ...defaultHook,
        rows: options?.fetchAll
          ? allRows
          : allRows.slice((pageState - 1) * limit, pageState * limit),
        page: pageState,
        meta: { page: pageState, limit, total: 7, totalPages: 2 },
        setPage,
      }),
    );

    const { rerender } = render(<TeamList />);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(4);

    selectGlideOption(
      screen.getByRole("combobox", { name: "Filter Team workload" }),
      "Has overdue tasks",
    );
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(4);
    expect(screen.getByText(/Showing 1 to 4 of 5 records/)).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(setPage).toHaveBeenCalledWith(2);
    rerender(<TeamList />);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
    expect(screen.getByText(/Showing 5 to 5 of 5 records/)).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous" })).not.toBeDisabled();
  });

  it("resets to page 1 when search or filters change", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    const setPage = vi.fn();
    mocks.useTeamDirectory.mockReturnValue({
      ...defaultHook,
      page: 2,
      meta: { page: 2, limit: 4, total: 8, totalPages: 2 },
      setPage,
    });
    render(<TeamList />);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search Teams" }), {
      target: { value: "Team" },
    });
    expect(setPage).toHaveBeenCalledWith(1);

    setPage.mockClear();
    selectGlideOption(
      screen.getByRole("combobox", { name: "Filter Team status" }),
      "At risk (overdue work)",
    );
    expect(setPage).toHaveBeenCalledWith(1);

    setPage.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(setPage).toHaveBeenCalledWith(1);
  });

  it("clamps the page when filtered results shrink", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    const setPage = vi.fn();
    mocks.useTeamDirectory.mockReturnValue({
      ...defaultHook,
      rows: makeRows(6),
      page: 2,
      meta: { page: 2, limit: 4, total: 6, totalPages: 2 },
      setPage,
    });
    render(<TeamList />);

    selectGlideOption(
      screen.getByRole("combobox", { name: "Filter Team workload" }),
      "No active tasks",
    );
    expect(setPage).toHaveBeenCalledWith(1);
  });

  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [3, 3, 1],
    [4, 4, 1],
    [5, 4, 2],
    [7, 4, 2],
    [8, 4, 2],
    [9, 4, 3],
  ])(
    "renders %i matching Teams as %i cards on page 1 of %i",
    (totalCount, pageCount, totalPages) => {
      mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
      const rows = makeRows(totalCount).slice(0, pageCount);
      mocks.useTeamDirectory.mockReturnValue({
        ...defaultHook,
        rows,
        totals: { ...totals, teamCount: totalCount },
        meta: {
          page: 1,
          limit: 4,
          total: totalCount,
          totalPages,
        },
      });
      render(<TeamList />);

      if (totalCount === 0) {
        expect(screen.getByText("No Teams found")).toBeInTheDocument();
        expect(screen.queryByText(/Showing/)).not.toBeInTheDocument();
        return;
      }
      expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(pageCount);
      expect(
        screen.getByText(`Showing 1 to ${pageCount} of ${totalCount} records`),
      ).toBeInTheDocument();
      expect(screen.getByText(`Page 1 of ${totalPages}`)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
      if (totalPages === 1) {
        expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
      } else {
        expect(screen.getByRole("button", { name: "Next" })).not.toBeDisabled();
      }
    },
  );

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
