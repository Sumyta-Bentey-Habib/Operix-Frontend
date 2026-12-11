import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TaskTeamPicker } from "@/features/tasks/components/TaskTeamPicker";
import { useTeams } from "@/features/teams/hooks/use-teams";
import type { Team } from "@/features/teams/types/team.types";

vi.mock("@/features/teams/hooks/use-teams", () => ({
  useTeams: vi.fn(),
}));

const useTeamsMock = vi.mocked(useTeams);

const team = (id: string, name: string): Team => ({
  id,
  name,
  adminId: "admin-1",
  createdAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-10-01T00:00:00.000Z",
});

describe("TaskTeamPicker compact trigger", () => {
  beforeEach(() => {
    useTeamsMock.mockReset();
    useTeamsMock.mockReturnValue({
      teams: [team("team-a", "Team Alpha"), team("team-b", "Team Beta")],
      meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
      page: 1,
      loading: false,
      error: null,
      setPage: vi.fn(),
      refresh: vi.fn(),
    });
  });

  it("keeps the Team list out of the resting layout", () => {
    render(<TaskTeamPicker selectedTeamId="" variant="compact" onSelect={vi.fn()} />);

    const trigger = screen.getByRole("button", { name: /target team: select a team/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /Team Alpha/ })).not.toBeInTheDocument();
  });

  it("opens on press, reports the choice and refocuses the trigger", () => {
    const onSelect = vi.fn();

    render(<TaskTeamPicker selectedTeamId="" variant="compact" onSelect={onSelect} />);

    const trigger = screen.getByRole("button", { name: /target team: select a team/i });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: /Team Alpha/ }));

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "team-a" }));
    expect(screen.queryByRole("button", { name: /Team Alpha/ })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes the popover on Escape", () => {
    render(<TaskTeamPicker selectedTeamId="" variant="compact" onSelect={vi.fn()} />);

    const trigger = screen.getByRole("button", { name: /target team: select a team/i });
    fireEvent.click(trigger);
    expect(screen.getByRole("button", { name: /Team Beta/ })).toBeInTheDocument();

    fireEvent.keyDown(trigger, { key: "Escape" });

    expect(screen.queryByRole("button", { name: /Team Beta/ })).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("clears an already selected Team when it is pressed again", () => {
    const onClear = vi.fn();

    render(
      <TaskTeamPicker
        selectedTeamId="team-a"
        selectedTeam={team("team-a", "Team Alpha")}
        variant="compact"
        onSelect={vi.fn()}
        onClear={onClear}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /target team: team alpha/i }));
    fireEvent.click(screen.getByRole("button", { name: /Team Alpha/, pressed: true }));

    expect(onClear).toHaveBeenCalled();
  });

  it("shows load failure in the trigger instead of an empty selector", () => {
    useTeamsMock.mockReturnValue({
      teams: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      page: 1,
      loading: false,
      error: new Error("boom"),
      setPage: vi.fn(),
      refresh: vi.fn(),
    });

    render(<TaskTeamPicker selectedTeamId="" variant="compact" onSelect={vi.fn()} />);

    expect(screen.getByRole("button", { name: /target team: select a team/i })).toHaveTextContent(
      "Unable to load Teams",
    );
  });
});
