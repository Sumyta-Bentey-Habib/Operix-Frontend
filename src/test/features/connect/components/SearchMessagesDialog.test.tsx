import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchMessagesDialog } from "@/features/connect/components/SearchMessagesDialog/SearchMessagesDialog";
import type { ChatConversation } from "@/features/connect/types/connect.types";
import { openGlideSelect, selectGlideOption } from "@/test/support/ui/glide-select";

const searchMessages = vi.fn();

vi.mock("@/features/connect/api/connect.api", () => ({
  connectApi: {
    searchMessages: (...args: unknown[]) => searchMessages(...args),
  },
}));

const viewer = {
  id: "viewer-1",
  name: "Avijit Dey",
  role: "SUPER_ADMIN" as const,
  status: "ACTIVE" as const,
};

const peer = {
  id: "peer-1",
  name: "Sara Das",
  role: "MEMBER" as const,
  status: "ACTIVE" as const,
};

const conversation: ChatConversation = {
  id: "conv-direct",
  type: "DIRECT",
  title: "Sara Das",
  participants: [
    { user: viewer, role: "MEMBER", joinedAt: "2026-12-01T00:00:00.000Z" },
    { user: peer, role: "MEMBER", joinedAt: "2026-12-01T00:00:00.000Z" },
  ],
  channel: null,
  lastMessage: null,
  lastMessageAt: null,
  sequenceCounter: "2",
  lastReadSequence: "0",
  unreadCount: 0,
  createdAt: "2026-12-01T00:00:00.000Z",
};

describe("SearchMessagesDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("runs a keyword search and opens the accessible conversation", async () => {
    searchMessages.mockResolvedValue({
      data: [
        {
          messageId: "m1",
          conversation: {
            id: "conv-direct",
            type: "DIRECT",
            title: "Sara Das",
            channel: null,
            counterpart: peer,
          },
          author: peer,
          excerpt: "The inventory <b>reconciliation</b> is done.",
          sequence: "2",
          createdAt: "2026-12-14T10:00:00.000Z",
          relevance: 0.8,
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1, sort: "relevance", query: "inventory" },
    });

    const onOpenConversation = vi.fn();
    const onClose = vi.fn();

    render(
      <SearchMessagesDialog
        open
        conversations={[conversation]}
        initialConversationId={null}
        onClose={onClose}
        onOpenConversation={onOpenConversation}
      />,
    );

    fireEvent.change(screen.getByLabelText("Search text"), { target: { value: "inventory" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(
      await screen.findByText(/The inventory <b>reconciliation<\/b> is done\./),
    ).toBeInTheDocument();
    expect(searchMessages).toHaveBeenCalledWith({
      q: "inventory",
      conversationId: undefined,
      senderId: undefined,
      from: undefined,
      to: undefined,
      sort: "relevance",
      page: 1,
      limit: 20,
    });

    fireEvent.click(
      screen
        .getByText(/The inventory <b>reconciliation<\/b> is done\./)
        .closest("button") as HTMLElement,
    );

    expect(onOpenConversation).toHaveBeenCalledWith("conv-direct");
    expect(onClose).toHaveBeenCalled();
  });

  it("disables the sender filter until a conversation is chosen", () => {
    render(
      <SearchMessagesDialog
        open
        conversations={[conversation]}
        initialConversationId={null}
        onClose={vi.fn()}
        onOpenConversation={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Sender")).toBeDisabled();

    selectGlideOption(screen.getByLabelText("Conversation"), "Sara Das");

    expect(screen.getByLabelText("Sender")).toBeEnabled();
    const senderListbox = openGlideSelect(screen.getByLabelText("Sender"));
    expect(within(senderListbox).getByRole("option", { name: "Sara Das" })).toBeInTheDocument();
  });

  it("rejects an inverted date range before calling the API", async () => {
    render(
      <SearchMessagesDialog
        open
        conversations={[conversation]}
        initialConversationId={null}
        onClose={vi.fn()}
        onOpenConversation={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-12-10" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-12-01" } });

    const form = screen.getByRole("button", { name: "Search" }).closest("form") as HTMLFormElement;
    fireEvent.submit(form);

    expect(
      await screen.findByText(/start date must not be after the end date/i),
    ).toBeInTheDocument();
    expect(searchMessages).not.toHaveBeenCalled();
  });

  it("renders an honest empty result", async () => {
    searchMessages.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0, sort: "relevance", query: "zzz" },
    });

    render(
      <SearchMessagesDialog
        open
        conversations={[conversation]}
        initialConversationId={null}
        onClose={vi.fn()}
        onOpenConversation={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Search text"), { target: { value: "zzz" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("No messages matched this search.")).toBeInTheDocument();
  });

  it("prefills the active conversation and never fetches while closed", async () => {
    render(
      <SearchMessagesDialog
        open={false}
        conversations={[conversation]}
        initialConversationId="conv-direct"
        onClose={vi.fn()}
        onOpenConversation={vi.fn()}
      />,
    );

    await waitFor(() => expect(searchMessages).not.toHaveBeenCalled());

    render(
      <SearchMessagesDialog
        open
        conversations={[conversation]}
        initialConversationId="conv-direct"
        onClose={vi.fn()}
        onOpenConversation={vi.fn()}
      />,
    );

    expect(screen.getAllByLabelText("Conversation")[0]).toHaveTextContent("Sara Das");
    expect(searchMessages).not.toHaveBeenCalled();
  });
});
