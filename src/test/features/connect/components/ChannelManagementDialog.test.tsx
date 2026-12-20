import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChannelManagementDialog } from "@/features/connect/components/ChannelManagementDialog/ChannelManagementDialog";
import type { ChatChannelDetail } from "@/features/connect/types/connect.types";

const updateChannel = vi.fn();
const addChannelParticipant = vi.fn();
const removeChannelParticipant = vi.fn();
const transferChannelOwnership = vi.fn();
const leaveChannel = vi.fn();
const listRecipients = vi.fn();

vi.mock("@/features/connect/api/connect.api", () => ({
  connectApi: {
    updateChannel: (...args: unknown[]) => updateChannel(...args),
    addChannelParticipant: (...args: unknown[]) => addChannelParticipant(...args),
    removeChannelParticipant: (...args: unknown[]) => removeChannelParticipant(...args),
    transferChannelOwnership: (...args: unknown[]) => transferChannelOwnership(...args),
    leaveChannel: (...args: unknown[]) => leaveChannel(...args),
    listRecipients: (...args: unknown[]) => listRecipients(...args),
  },
}));

const viewer = {
  id: "viewer-1",
  name: "Avijit Dey",
  role: "SUPER_ADMIN" as const,
  status: "ACTIVE" as const,
};
const peer = { id: "peer-1", name: "Sara Das", role: "ADMIN" as const, status: "ACTIVE" as const };
const third = {
  id: "peer-2",
  name: "Rahul Das",
  role: "MEMBER" as const,
  status: "ACTIVE" as const,
};

const ownedDetail: ChatChannelDetail = {
  id: "conv-channel",
  name: "operations",
  description: "Operational coordination",
  visibility: "ORGANIZATION",
  team: null,
  owner: viewer,
  viewerRole: "ADMIN",
  participants: [
    { user: viewer, role: "ADMIN", joinedAt: "2026-12-01T00:00:00.000Z" },
    { user: peer, role: "MEMBER", joinedAt: "2026-12-01T00:00:00.000Z" },
    { user: third, role: "MEMBER", joinedAt: "2026-12-01T00:00:00.000Z" },
  ],
  lastMessageAt: null,
  sequenceCounter: "0",
  lastReadSequence: "0",
  unreadCount: 0,
  createdAt: "2026-12-01T00:00:00.000Z",
};

const memberDetail: ChatChannelDetail = {
  ...ownedDetail,
  owner: peer,
  viewerRole: "MEMBER",
  participants: [
    { user: peer, role: "ADMIN", joinedAt: "2026-12-01T00:00:00.000Z" },
    { user: viewer, role: "MEMBER", joinedAt: "2026-12-01T00:00:00.000Z" },
  ],
};

const rowFor = (name: string): HTMLElement => screen.getByText(name).closest("li") as HTMLElement;

describe("ChannelManagementDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("lets the owner edit, invite, remove and transfer", async () => {
    listRecipients.mockResolvedValue({
      data: [{ id: "peer-9", name: "Aditi Kar", role: "MEMBER", team: null, dmEligible: true }],
      meta: { limit: 15, hasMore: false },
    });
    updateChannel.mockResolvedValue(ownedDetail);
    addChannelParticipant.mockResolvedValue(ownedDetail);
    removeChannelParticipant.mockResolvedValue(ownedDetail);
    transferChannelOwnership.mockResolvedValue({ ...ownedDetail, owner: peer });

    render(
      <ChannelManagementDialog
        open
        detail={ownedDetail}
        viewerId="viewer-1"
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onLeft={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Name")).toHaveValue("operations");
    expect(await screen.findByText("Aditi Kar")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "operations-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(updateChannel).toHaveBeenCalledWith("conv-channel", {
        name: "operations-2",
        description: "Operational coordination",
      }),
    );

    fireEvent.click(within(rowFor("Rahul Das")).getByRole("button", { name: "Remove" }));
    await waitFor(() =>
      expect(removeChannelParticipant).toHaveBeenCalledWith("conv-channel", "peer-2"),
    );

    fireEvent.click(within(rowFor("Sara Das")).getByRole("button", { name: "Transfer owner" }));
    fireEvent.click(within(rowFor("Sara Das")).getByRole("button", { name: "Confirm" }));
    await waitFor(() =>
      expect(transferChannelOwnership).toHaveBeenCalledWith("conv-channel", "peer-1"),
    );

    fireEvent.click(screen.getByRole("button", { name: "Invite" }));
    await waitFor(() =>
      expect(addChannelParticipant).toHaveBeenCalledWith("conv-channel", "peer-9"),
    );
  });

  it("hides admin controls from a member and confirms leaving", async () => {
    listRecipients.mockResolvedValue({ data: [], meta: { limit: 15, hasMore: false } });
    leaveChannel.mockResolvedValue({ left: true });

    const onLeft = vi.fn();
    const onClose = vi.fn();

    render(
      <ChannelManagementDialog
        open
        detail={memberDetail}
        viewerId="viewer-1"
        onClose={onClose}
        onUpdated={vi.fn()}
        onLeft={onLeft}
      />,
    );

    expect(screen.queryByLabelText("Name")).toBeNull();
    expect(screen.queryByRole("button", { name: "Invite" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Transfer owner" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Leave channel" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm leave" }));

    await waitFor(() => expect(leaveChannel).toHaveBeenCalledWith("conv-channel"));
    expect(onLeft).toHaveBeenCalledWith("conv-channel");
    expect(onClose).toHaveBeenCalled();
  });

  it("does not render for a closed dialog", () => {
    render(
      <ChannelManagementDialog
        open={false}
        detail={ownedDetail}
        viewerId="viewer-1"
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onLeft={vi.fn()}
      />,
    );

    expect(screen.queryByText("Members")).toBeNull();
  });
});
