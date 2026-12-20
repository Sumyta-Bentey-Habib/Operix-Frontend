import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { ConversationSidebar } from "@/features/connect/components/ConversationSidebar/ConversationSidebar";
import type { ChatChannelListItem, ChatConversation } from "@/features/connect/types/connect.types";

const viewer = {
  id: "viewer-1",
  name: "Avijit Dey",
  role: "SUPER_ADMIN" as const,
  status: "ACTIVE" as const,
};

const peer = {
  id: "peer-1",
  name: "Sampa Das",
  role: "MEMBER" as const,
  status: "ACTIVE" as const,
};

const channelConversation: ChatConversation = {
  id: "conv-channel",
  type: "CHANNEL",
  title: "operations",
  participants: [{ user: viewer, role: "ADMIN", joinedAt: "2026-12-01T00:00:00.000Z" }],
  channel: {
    name: "operations",
    description: "Operational coordination",
    visibility: "TEAM",
    team: { id: "team-1", name: "Operations" },
    owner: viewer,
    viewerRole: "ADMIN",
  },
  lastMessage: null,
  lastMessageAt: "2026-12-14T10:00:00.000Z",
  sequenceCounter: "4",
  lastReadSequence: "2",
  unreadCount: 3,
  createdAt: "2026-12-01T00:00:00.000Z",
};

const directConversation: ChatConversation = {
  id: "conv-direct",
  type: "DIRECT",
  title: "Sampa Das",
  participants: [
    { user: viewer, role: "MEMBER", joinedAt: "2026-12-01T00:00:00.000Z" },
    { user: peer, role: "MEMBER", joinedAt: "2026-12-01T00:00:00.000Z" },
  ],
  channel: null,
  lastMessage: {
    id: "message-1",
    sequence: "2",
    preview: "The report is ready.",
    author: peer,
    createdAt: "2026-12-14T09:30:00.000Z",
  },
  lastMessageAt: "2026-12-14T09:30:00.000Z",
  sequenceCounter: "2",
  lastReadSequence: "1",
  unreadCount: 1,
  createdAt: "2026-12-01T00:00:00.000Z",
};

const discoverable: ChatChannelListItem = {
  id: "conv-discover",
  name: "compliance",
  description: null,
  visibility: "ORGANIZATION",
  team: null,
  owner: viewer,
  joined: false,
  canJoin: true,
  participantCount: 5,
  viewerRole: null,
  lastMessageAt: null,
  createdAt: "2026-12-01T00:00:00.000Z",
};

const renderSidebar = (overrides: Partial<ComponentProps<typeof ConversationSidebar>> = {}) => {
  const props: ComponentProps<typeof ConversationSidebar> = {
    viewerId: viewer.id,
    conversations: [channelConversation, directConversation],
    channels: [discoverable],
    selectedId: null,
    loading: false,
    error: null,
    presenceFor: () => "UNKNOWN",
    onSelectConversation: vi.fn(),
    onSelectChannelPreview: vi.fn(),
    onNewMessage: vi.fn(),
    onCreateChannel: vi.fn(),
    onBrowseChannels: vi.fn(),
    onOpenSearch: vi.fn(),
    onOpenInbox: vi.fn(),
    onRetry: vi.fn(),
    ...overrides,
  };

  render(<ConversationSidebar {...props} />);
  return props;
};

describe("ConversationSidebar", () => {
  it("lists joined channels, discoverable channels and direct messages", () => {
    renderSidebar();

    expect(screen.getByRole("button", { name: /operations/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /compliance/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sampa Das/ })).toBeInTheDocument();
    expect(screen.getByText("Join")).toBeInTheDocument();
  });

  it("shows real unread counts and the Inbox total", () => {
    renderSidebar();

    const inbox = screen.getByRole("button", { name: /Inbox/ });
    expect(within(inbox).getByText("4")).toBeInTheDocument();

    const channelRow = screen.getByRole("button", { name: /operations/ });
    expect(within(channelRow).getByText("3")).toBeInTheDocument();
  });

  it("presents unknown presence neutrally instead of guessing Offline", () => {
    renderSidebar();

    expect(screen.getAllByText("Presence unavailable").length).toBeGreaterThan(0);
    expect(screen.queryByText("Offline")).toBeNull();
  });

  it("marks unsupported reference controls as unavailable, not functional", () => {
    renderSidebar();

    expect(screen.getByText("Mentions").closest("[aria-disabled]")).not.toBeNull();
    expect(screen.getByText("Saved").closest("[aria-disabled]")).not.toBeNull();
    expect(screen.getByText("Announcements").closest("[aria-disabled]")).not.toBeNull();
    expect(screen.getByText("Threads")).toHaveAttribute("aria-disabled", "true");
  });

  it("routes selection through the supplied callbacks", () => {
    const props = renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: /operations/ }));
    fireEvent.click(screen.getByRole("button", { name: /compliance/ }));
    fireEvent.click(screen.getByRole("button", { name: /Sampa Das/ }));

    expect(props.onSelectConversation).toHaveBeenCalledWith("conv-channel");
    expect(props.onSelectChannelPreview).toHaveBeenCalledWith(discoverable);
    expect(props.onSelectConversation).toHaveBeenCalledWith("conv-direct");
  });

  it("opens search, inbox, browse and creation surfaces", () => {
    const props = renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: /Search in Connect/ }));
    fireEvent.click(screen.getByRole("button", { name: /Inbox/ }));
    fireEvent.click(screen.getByRole("button", { name: /Browse/ }));
    fireEvent.click(screen.getByRole("button", { name: "Create a channel" }));
    fireEvent.click(screen.getByRole("button", { name: "Start a direct message" }));

    expect(props.onOpenSearch).toHaveBeenCalled();
    expect(props.onOpenInbox).toHaveBeenCalled();
    expect(props.onBrowseChannels).toHaveBeenCalled();
    expect(props.onCreateChannel).toHaveBeenCalled();
    expect(props.onNewMessage).toHaveBeenCalled();
  });

  it("shows an honest empty state for channels", () => {
    renderSidebar({ conversations: [], channels: [] });

    expect(screen.getByText("No channels yet.")).toBeInTheDocument();
    expect(screen.getByText("No direct messages yet.")).toBeInTheDocument();
  });
});
