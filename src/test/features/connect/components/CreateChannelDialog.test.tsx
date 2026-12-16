import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { CreateChannelDialog } from "@/features/connect/components/CreateChannelDialog/CreateChannelDialog";
import type { ChatChannelDetail } from "@/features/connect/types/connect.types";
import { openGlideSelect, selectGlideOption } from "@/test/support/ui/glide-select";

const createChannel = vi.fn();
const listTeams = vi.fn();

vi.mock("@/features/connect/api/connect.api", () => ({
  connectApi: {
    createChannel: (...args: unknown[]) => createChannel(...args),
  },
}));

vi.mock("@/features/teams/api/team.api", () => ({
  teamApi: {
    list: (...args: unknown[]) => listTeams(...args),
  },
}));

const createdChannel: ChatChannelDetail = {
  id: "conv-new",
  name: "team-ops",
  description: null,
  visibility: "TEAM",
  team: { id: "team-1", name: "Operations" },
  owner: {
    id: "peer-1",
    name: "Sara Das",
    role: "ADMIN",
    status: "ACTIVE",
  },
  viewerRole: null,
  participants: [],
  lastMessageAt: null,
  sequenceCounter: "0",
  lastReadSequence: "0",
  unreadCount: 0,
  createdAt: "2026-12-14T10:00:00.000Z",
};

describe("CreateChannelDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("offers a Member only the Private visibility", () => {
    render(<CreateChannelDialog open role="MEMBER" onClose={vi.fn()} onCreated={vi.fn()} />);

    const listbox = openGlideSelect(screen.getByLabelText("Visibility"));
    const options = within(listbox)
      .getAllByRole("option")
      .map((option) => option.getAttribute("data-value"));

    expect(options).toEqual(["PRIVATE"]);
  });

  it("creates a TEAM channel with the selected Team", async () => {
    listTeams.mockResolvedValue({
      data: [
        {
          id: "team-1",
          name: "Operations",
          adminId: "peer-1",
          createdAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });
    createChannel.mockResolvedValue(createdChannel);

    const onCreated = vi.fn();
    const onClose = vi.fn();

    render(<CreateChannelDialog open role="SUPER_ADMIN" onClose={onClose} onCreated={onCreated} />);

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "team-ops" } });

    selectGlideOption(screen.getByLabelText("Visibility"), "Team");

    await waitFor(() => expect(screen.getByLabelText("Team")).toBeEnabled());
    selectGlideOption(screen.getByLabelText("Team"), "Operations");
    fireEvent.click(screen.getByRole("button", { name: "Create channel" }));

    await waitFor(() =>
      expect(createChannel).toHaveBeenCalledWith({
        name: "team-ops",
        visibility: "TEAM",
        teamId: "team-1",
      }),
    );
    expect(onCreated).toHaveBeenCalledWith(createdChannel);
    expect(onClose).toHaveBeenCalled();
  });

  it("surfaces an inactive Team administrator as a refusal", async () => {
    listTeams.mockResolvedValue({
      data: [
        {
          id: "team-1",
          name: "Operations",
          adminId: "peer-1",
          createdAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });
    createChannel.mockRejectedValue(
      new OperixApiError("Team administrator unavailable", {
        status: 409,
        code: "CONNECT_CHANNEL_TEAM_ADMIN_UNAVAILABLE",
        details: null,
      }),
    );

    render(<CreateChannelDialog open role="SUPER_ADMIN" onClose={vi.fn()} onCreated={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "team-ops" } });
    selectGlideOption(screen.getByLabelText("Visibility"), "Team");
    await waitFor(() => expect(screen.getByLabelText("Team")).toBeEnabled());
    selectGlideOption(screen.getByLabelText("Team"), "Operations");
    fireEvent.click(screen.getByRole("button", { name: "Create channel" }));

    expect(await screen.findByText(/The Team has no active administrator/i)).toBeInTheDocument();
  });

  it("does not submit a TEAM channel without a Team", async () => {
    listTeams.mockResolvedValue({
      data: [
        {
          id: "team-1",
          name: "Operations",
          adminId: "peer-1",
          createdAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });

    render(<CreateChannelDialog open role="ADMIN" onClose={vi.fn()} onCreated={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "team-ops" } });
    selectGlideOption(screen.getByLabelText("Visibility"), "Team");
    fireEvent.click(screen.getByRole("button", { name: "Create channel" }));

    expect(await screen.findByText(/Choose the Team that owns this channel/i)).toBeInTheDocument();
    expect(createChannel).not.toHaveBeenCalled();
  });
});
