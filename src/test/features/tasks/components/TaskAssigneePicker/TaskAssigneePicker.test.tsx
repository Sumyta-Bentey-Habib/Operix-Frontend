import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TaskAssigneePicker } from "@/features/tasks/components/TaskAssigneePicker";
import { memberApi } from "@/features/members/api/member.api";
import type { Member } from "@/features/members/types/member.types";

vi.mock("@/features/members/api/member.api", () => ({
  memberApi: { list: vi.fn() },
}));

const listMock = vi.mocked(memberApi.list);

const makeMember = (id: string, name: string, overrides: Partial<Member> = {}): Member => ({
  id,
  name,
  role: "MEMBER",
  email: `${id}@example.com`,
  employeeId: null,
  designation: null,
  status: "ACTIVE",
  createdAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-10-01T00:00:00.000Z",
  ...overrides,
});

const page = (data: Member[]) => ({
  data,
  meta: { page: 1, limit: 20, total: data.length, totalPages: data.length > 0 ? 1 : 0 },
});

describe("TaskAssigneePicker Team filtering", () => {
  beforeEach(() => {
    listMock.mockReset();
  });

  it("scopes the request to the Team and explains an empty Team", async () => {
    listMock.mockResolvedValue(page([]));

    render(<TaskAssigneePicker selectedMemberId="" teamId="team-a" onSelect={vi.fn()} />);

    expect(await screen.findByText("No Members in this Team")).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith(
      { page: 1, limit: 20, teamId: "team-a" },
      expect.objectContaining({ signal: expect.anything() }),
    );
  });

  it("keeps the unscoped request and copy when no Team is supplied", async () => {
    listMock.mockResolvedValue(page([]));

    render(<TaskAssigneePicker selectedMemberId="" onSelect={vi.fn()} />);

    expect(await screen.findByText("No Members on this page")).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith(
      { page: 1, limit: 20 },
      expect.objectContaining({ signal: expect.anything() }),
    );
  });

  it("reloads from page 1 and ignores a stale response after the Team changes", async () => {
    let resolveTeamA: (value: ReturnType<typeof page>) => void = () => {};
    let resolveTeamB: (value: ReturnType<typeof page>) => void = () => {};

    listMock
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveTeamA = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveTeamB = resolve;
          }),
      );

    const { rerender } = render(
      <TaskAssigneePicker selectedMemberId="" teamId="team-a" onSelect={vi.fn()} />,
    );
    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(1));

    rerender(<TaskAssigneePicker selectedMemberId="" teamId="team-b" onSelect={vi.fn()} />);
    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(2));

    // The new Team always starts from page 1.
    expect(listMock).toHaveBeenLastCalledWith(
      { page: 1, limit: 20, teamId: "team-b" },
      expect.objectContaining({ signal: expect.anything() }),
    );

    await act(async () => {
      resolveTeamB(page([makeMember("member-b", "Member B")]));
    });
    expect(await screen.findByText("Member B")).toBeInTheDocument();

    // The previous Team's response lands late and must not replace the list.
    await act(async () => {
      resolveTeamA(page([makeMember("member-a", "Member A")]));
    });
    expect(screen.queryByText("Member A")).not.toBeInTheDocument();
    expect(screen.getByText("Member B")).toBeInTheDocument();
  });

  it("renders the row variant", async () => {
    listMock.mockResolvedValue(page([makeMember("member-1", "Member One")]));

    render(
      <TaskAssigneePicker selectedMemberId="" teamId="team-a" variant="row" onSelect={vi.fn()} />,
    );

    expect(await screen.findByRole("button", { name: /Member One/ })).toBeInTheDocument();
    // The card variant's email/employee detail is intentionally omitted.
    expect(screen.queryByText("member-1@example.com")).not.toBeInTheDocument();
  });

  it("keeps the detail card as the default variant", async () => {
    listMock.mockResolvedValue(page([makeMember("member-2", "Member Two")]));

    render(<TaskAssigneePicker selectedMemberId="" teamId="team-a" onSelect={vi.fn()} />);

    expect(await screen.findByText("member-2@example.com")).toBeInTheDocument();
  });
});

describe("TaskAssigneePicker assignment variant", () => {
  beforeEach(() => {
    listMock.mockReset();
  });

  it("filters loaded Members by name, email or designation and clears a no-match search", async () => {
    listMock.mockResolvedValue(
      page([
        makeMember("member-1", "Rohan Sen", {
          designation: "Operations",
          employeeId: "EMP-101",
          email: "rohan@example.com",
        }),
        makeMember("member-2", "Priya Malhotra", {
          designation: "Planning",
          employeeId: "EMP-102",
          email: "priya.planning@example.com",
        }),
      ]),
    );

    render(
      <TaskAssigneePicker
        selectedMemberId=""
        teamId="team-a"
        variant="assignment"
        onSelect={vi.fn()}
      />,
    );

    expect(await screen.findByRole("button", { name: /Rohan Sen/ })).toBeInTheDocument();
    const search = screen.getByRole("searchbox", { name: "Search loaded Members" });
    expect(fireEvent.keyDown(search, { key: "Enter" })).toBe(false);

    fireEvent.change(search, { target: { value: "planning" } });
    expect(screen.queryByRole("button", { name: /Rohan Sen/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Priya Malhotra/ })).toHaveTextContent(
      "Planning · EMP-102",
    );

    fireEvent.change(search, { target: { value: "rohan@example.com" } });
    expect(screen.getByRole("button", { name: /Rohan Sen/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Priya Malhotra/ })).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "nobody" } });
    expect(screen.getByRole("status")).toHaveTextContent("No loaded Members match “nobody”.");
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("button", { name: /Rohan Sen/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Priya Malhotra/ })).toBeInTheDocument();
  });

  it("selects an active Member, toggles clear on re-click and disables inactive rows", async () => {
    const onSelect = vi.fn();
    const onClear = vi.fn();
    listMock.mockResolvedValue(
      page([
        makeMember("member-active", "Active Member", { designation: "Operations" }),
        makeMember("member-inactive", "Inactive Member", {
          status: "INACTIVE",
          designation: "Operations",
        }),
      ]),
    );

    const { rerender } = render(
      <TaskAssigneePicker
        selectedMemberId=""
        teamId="team-a"
        teamName="HELLO TEAM"
        variant="assignment"
        onSelect={onSelect}
        onClear={onClear}
      />,
    );

    const activeOption = await screen.findByRole("button", { name: /Active Member/ });
    const inactiveOption = screen.getByRole("button", { name: /Inactive Member/ });
    expect(activeOption).toHaveTextContent("Operations · HELLO TEAM");
    expect(inactiveOption).toBeDisabled();
    expect(inactiveOption).toHaveTextContent("INACTIVE");

    fireEvent.click(activeOption);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "member-active" }));

    rerender(
      <TaskAssigneePicker
        selectedMemberId="member-active"
        teamId="team-a"
        teamName="HELLO TEAM"
        variant="assignment"
        onSelect={onSelect}
        onClear={onClear}
      />,
    );

    const selectedOption = screen.getByRole("button", { name: /Active Member/ });
    expect(selectedOption).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(selectedOption);
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("keeps pagination working and explains page-local filtering when more pages exist", async () => {
    listMock.mockResolvedValue({
      data: [makeMember("member-1", "Member One", { designation: "Operations" })],
      meta: { page: 1, limit: 20, total: 45, totalPages: 3 },
    });

    render(
      <TaskAssigneePicker
        selectedMemberId=""
        teamId="team-a"
        variant="assignment"
        onSelect={vi.fn()}
      />,
    );

    expect(await screen.findByRole("button", { name: /Member One/ })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search loaded Members" }), {
      target: { value: "member" },
    });
    expect(screen.getByText("Filtering Members loaded on this page only.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(listMock).toHaveBeenLastCalledWith(
        { page: 2, limit: 20, teamId: "team-a" },
        expect.objectContaining({ signal: expect.anything() }),
      ),
    );
  });
});

describe("TaskAssigneePicker compact trigger", () => {
  beforeEach(() => {
    listMock.mockReset();
    listMock.mockResolvedValue(page([makeMember("member-1", "Member One")]));
  });

  it("keeps the list closed until the trigger is pressed", async () => {
    render(
      <TaskAssigneePicker
        selectedMemberId=""
        teamId="team-a"
        variant="compact"
        onSelect={vi.fn()}
      />,
    );

    const trigger = await screen.findByRole("button", { name: /assignee: select a member/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /Member One/ })).not.toBeInTheDocument();
  });

  it("opens the popover, selects a Member and returns focus to the trigger", async () => {
    const onSelect = vi.fn();

    render(
      <TaskAssigneePicker
        selectedMemberId=""
        teamId="team-a"
        variant="compact"
        onSelect={onSelect}
      />,
    );

    const trigger = await screen.findByRole("button", { name: /assignee: select a member/i });
    fireEvent.click(trigger);

    const option = await screen.findByRole("button", { name: /Member One/ });
    fireEvent.click(option);

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "member-1" }));
    expect(screen.queryByRole("button", { name: /Member One/ })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes on Escape and keeps focus on the trigger", async () => {
    render(
      <TaskAssigneePicker
        selectedMemberId=""
        teamId="team-a"
        variant="compact"
        onSelect={vi.fn()}
      />,
    );

    const trigger = await screen.findByRole("button", { name: /assignee: select a member/i });
    fireEvent.click(trigger);
    expect(await screen.findByRole("button", { name: /Member One/ })).toBeInTheDocument();

    fireEvent.keyDown(trigger, { key: "Escape" });

    expect(screen.queryByRole("button", { name: /Member One/ })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("shows the selected Member in the resting trigger", async () => {
    render(
      <TaskAssigneePicker
        selectedMemberId="member-1"
        selectedMember={makeMember("member-1", "Member One")}
        teamId="team-a"
        variant="compact"
        onSelect={vi.fn()}
      />,
    );

    expect(
      await screen.findByRole("button", { name: /assignee: member one/i }),
    ).toBeInTheDocument();
  });
});
