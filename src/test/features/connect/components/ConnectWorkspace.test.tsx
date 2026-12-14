import React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConnectWorkspace } from "@/features/connect/components/ConnectWorkspace/ConnectWorkspace";

/* ------------------------------------------------------------------ */
/* Mocked shell dependencies                                          */
/* ------------------------------------------------------------------ */

const rt = vi.hoisted(() => {
  class Unavailable extends Error {
    constructor(message = "Live updates are not connected.") {
      super(message);
      this.name = "ConnectRealtimeUnavailableError";
    }
  }

  const listeners = new Set<() => void>();
  const handlers = new Map<string, Set<(payload: unknown) => void>>();

  return {
    Unavailable,
    listeners,
    handlers,
    version: 0,
    state: {
      connectionState: "ONLINE" as "ONLINE" | "RECONNECTING" | "OFFLINE" | "CONNECTING",
      typingIds: [] as string[],
    },
    subscribeStore: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => rt.version,
    setConnectionState(next: "ONLINE" | "RECONNECTING" | "OFFLINE" | "CONNECTING") {
      rt.state.connectionState = next;
      rt.version += 1;
      listeners.forEach((listener) => listener());
    },
    emit(event: string, payload: unknown) {
      rt.handlers.get(event)?.forEach((handler) => handler(payload));
    },
    fns: {
      subscribe: vi.fn().mockResolvedValue(true),
      unsubscribe: vi.fn(),
      sendMessage: vi.fn(),
      markRead: vi.fn(),
      startTyping: vi.fn(),
      stopTyping: vi.fn(),
      listTeams: vi.fn(),
      replace: vi.fn(),
    },
    params: new URLSearchParams(),
  };
});

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    viewer: {
      userId: "viewer-1",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      scope: { type: "GLOBAL" },
    },
    profile: { id: "viewer-1", name: "Avijit Dey", email: "avijit@example.test", image: null },
    role: "SUPER_ADMIN",
    status: "ACTIVE",
    scope: { type: "GLOBAL" },
    isAuthenticated: true,
    isLoading: false,
    hydrationStatus: "AUTHENTICATED",
    hydrationError: null,
    signIn: vi.fn(),
    signOut: vi.fn(),
    retryHydration: vi.fn(),
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: rt.fns.replace }),
  useSearchParams: () => rt.params,
}));

vi.mock("@/features/teams/api/team.api", () => ({
  teamApi: {
    list: (...args: unknown[]) => rt.fns.listTeams(...args),
  },
}));

vi.mock("@/features/connect/realtime/connect-realtime-provider", async () => {
  const ReactModule = await import("react");

  return {
    ConnectRealtimeUnavailableError: rt.Unavailable,
    useConnectRealtime: () => {
      ReactModule.useSyncExternalStore(rt.subscribeStore, rt.getSnapshot, rt.getSnapshot);

      return {
        connectionState: rt.state.connectionState,
        isOnline: rt.state.connectionState === "ONLINE",
        selfStatus: "ONLINE",
        heartbeatIntervalMs: 60_000,
        typingTimeoutMs: 6_000,
        statusFor: () => "UNKNOWN",
        typingUserIds: () => rt.state.typingIds,
        subscribe: rt.fns.subscribe,
        unsubscribe: rt.fns.unsubscribe,
        sendMessage: rt.fns.sendMessage,
        markRead: rt.fns.markRead,
        startTyping: rt.fns.startTyping,
        stopTyping: rt.fns.stopTyping,
        on: (event: string, handler: (payload: unknown) => void) => {
          const set = rt.handlers.get(event) ?? new Set();
          set.add(handler);
          rt.handlers.set(event, set);
          return () => set.delete(handler);
        },
      };
    },
  };
});

/* ------------------------------------------------------------------ */
/* Fixtures                                                            */
/* ------------------------------------------------------------------ */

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

const directConversation = {
  id: "conv-direct",
  type: "DIRECT" as const,
  title: "Sara Das",
  participants: [
    { user: viewer, role: "MEMBER" as const, joinedAt: "2026-12-01T00:00:00.000Z" },
    { user: peer, role: "MEMBER" as const, joinedAt: "2026-12-01T00:00:00.000Z" },
  ],
  channel: null,
  lastMessage: {
    id: "m1",
    sequence: "5",
    preview: "Hello from Sara",
    author: peer,
    createdAt: "2026-12-14T09:30:00.000Z",
  },
  lastMessageAt: "2026-12-14T09:30:00.000Z",
  sequenceCounter: "5",
  lastReadSequence: "0",
  unreadCount: 1,
  createdAt: "2026-12-01T00:00:00.000Z",
};

const channelConversation = {
  id: "conv-channel",
  type: "CHANNEL" as const,
  title: "operations",
  participants: [{ user: viewer, role: "ADMIN" as const, joinedAt: "2026-12-01T00:00:00.000Z" }],
  channel: {
    name: "operations",
    description: "Operational coordination",
    visibility: "TEAM" as const,
    team: { id: "team-1", name: "Operations" },
    owner: viewer,
    viewerRole: "ADMIN" as const,
  },
  lastMessage: null,
  lastMessageAt: null,
  sequenceCounter: "0",
  lastReadSequence: "0",
  unreadCount: 0,
  createdAt: "2026-12-01T00:00:00.000Z",
};

const directMessages = {
  data: [
    {
      id: "m1",
      conversationId: "conv-direct",
      sequence: "5",
      body: "Hello from Sara",
      author: peer,
      clientMessageId: null,
      createdAt: "2026-12-14T09:30:00.000Z",
      reactions: [],
    },
  ],
  meta: { limit: 50, hasMore: false, nextOlderCursor: null, nextNewerCursor: null },
};

/* ------------------------------------------------------------------ */
/* Fetch router                                                        */
/* ------------------------------------------------------------------ */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

interface RouterState {
  failNextSend: boolean;
  sequence: number;
  sentClientIds: string[];
}

let router: RouterState;

const installFetch = (): ReturnType<typeof vi.fn> => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = (init?.method ?? "GET").toUpperCase();
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null;

    if (url.pathname.endsWith("/connect/conversations") && method === "GET") {
      return json({
        data: [directConversation, channelConversation],
        meta: { page: 1, limit: 50, total: 2, totalPages: 1 },
      });
    }

    if (url.pathname.endsWith("/connect/channels") && method === "GET") {
      return json({
        data: [
          {
            id: "conv-channel",
            name: "operations",
            description: "Operational coordination",
            visibility: "TEAM",
            team: { id: "team-1", name: "Operations" },
            owner: viewer,
            joined: true,
            canJoin: false,
            participantCount: 1,
            viewerRole: "ADMIN",
            lastMessageAt: null,
            createdAt: "2026-12-01T00:00:00.000Z",
          },
          {
            id: "conv-discover",
            name: "compliance",
            description: null,
            visibility: "ORGANIZATION",
            team: null,
            owner: viewer,
            joined: false,
            canJoin: true,
            participantCount: 4,
            viewerRole: null,
            lastMessageAt: null,
            createdAt: "2026-12-01T00:00:00.000Z",
          },
        ],
        meta: { page: 1, limit: 100, total: 2, totalPages: 1 },
      });
    }

    if (url.pathname.endsWith("/connect/channels/conv-discover/join") && method === "POST") {
      return json({
        id: "conv-discover",
        name: "compliance",
        description: null,
        visibility: "ORGANIZATION",
        team: null,
        owner: viewer,
        viewerRole: "MEMBER",
        participants: [{ user: viewer, role: "MEMBER", joinedAt: "2026-12-14T10:00:00.000Z" }],
        lastMessageAt: null,
        sequenceCounter: "0",
        lastReadSequence: "0",
        unreadCount: 0,
        createdAt: "2026-12-14T10:00:00.000Z",
      });
    }

    if (
      url.pathname.endsWith("/connect/conversations/conv-discover/messages") &&
      method === "GET"
    ) {
      return json({
        data: [],
        meta: { limit: 50, hasMore: false, nextOlderCursor: null, nextNewerCursor: null },
      });
    }

    if (url.pathname.endsWith("/connect/conversations/conv-discover") && method === "GET") {
      return json({
        id: "conv-discover",
        type: "CHANNEL",
        title: "compliance",
        participants: [{ user: viewer, role: "MEMBER", joinedAt: "2026-12-14T10:00:00.000Z" }],
        channel: {
          name: "compliance",
          description: null,
          visibility: "ORGANIZATION",
          team: null,
          owner: viewer,
          viewerRole: "MEMBER",
        },
        lastMessage: null,
        lastMessageAt: null,
        sequenceCounter: "0",
        lastReadSequence: "0",
        unreadCount: 0,
        createdAt: "2026-12-14T10:00:00.000Z",
      });
    }

    if (url.pathname.endsWith("/connect/conversations/conv-direct") && method === "GET") {
      return json(directConversation);
    }

    if (url.pathname.endsWith("/connect/conversations/conv-direct/messages") && method === "GET") {
      if (url.searchParams.get("after")) {
        return json({
          data: [],
          meta: { limit: 100, hasMore: false, nextOlderCursor: null, nextNewerCursor: null },
        });
      }
      return json(directMessages);
    }

    if (url.pathname.endsWith("/connect/conversations/conv-direct/read") && method === "POST") {
      return json({
        lastReadSequence: String(body?.sequence ?? "0"),
        lastReadAt: "2026-12-14T10:00:00.000Z",
        unreadCount: 0,
      });
    }

    if (url.pathname.endsWith("/connect/conversations/conv-direct/messages") && method === "POST") {
      const clientMessageId = String(body?.clientMessageId ?? "");
      router.sentClientIds.push(clientMessageId);

      if (router.failNextSend) {
        router.failNextSend = false;
        return json({ message: "The request failed.", code: "API_ERROR" }, 500);
      }

      router.sequence += 1;

      return json({
        message: {
          id: `m-server-${router.sequence}`,
          conversationId: "conv-direct",
          sequence: String(router.sequence),
          body: String(body?.body ?? ""),
          author: viewer,
          clientMessageId,
          createdAt: "2026-12-14T10:01:00.000Z",
          reactions: [],
        },
        created: true,
      });
    }

    if (url.pathname.endsWith("/connect/channels") && method === "POST") {
      return json({
        id: "conv-new",
        name: String(body?.name ?? "team-ops"),
        description: null,
        visibility: "TEAM",
        team: { id: "team-1", name: "Operations" },
        owner: peer,
        viewerRole: null,
        participants: [{ user: peer, role: "ADMIN", joinedAt: "2026-12-14T10:00:00.000Z" }],
        lastMessageAt: null,
        sequenceCounter: "0",
        lastReadSequence: "0",
        unreadCount: 0,
        createdAt: "2026-12-14T10:00:00.000Z",
      });
    }

    if (url.pathname.includes("/connect/conversations/conv-new")) {
      return json({ message: "not found", code: "CONNECT_CONVERSATION_NOT_FOUND" }, 404);
    }

    return json({ message: "Unhandled request", code: "TEST_ROUTE_MISSING" }, 500);
  });

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

/* ------------------------------------------------------------------ */
/* Tests                                                               */
/* ------------------------------------------------------------------ */

describe("ConnectWorkspace", () => {
  beforeEach(() => {
    rt.handlers.clear();
    rt.listeners.clear();
    rt.version += 1;
    rt.state.connectionState = "ONLINE";
    rt.state.typingIds = [];
    rt.params = new URLSearchParams();
    Object.values(rt.fns).forEach((fn) => fn.mockClear());
    rt.fns.subscribe.mockResolvedValue(true);
    rt.fns.sendMessage.mockRejectedValue(new rt.Unavailable());
    rt.fns.markRead.mockRejectedValue(new rt.Unavailable());
    rt.fns.listTeams.mockResolvedValue({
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

    router = { failNextSend: false, sequence: 5, sentClientIds: [] };
    installFetch();

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
  });

  it("loads the directory, opens the URL conversation and marks it read", async () => {
    rt.params = new URLSearchParams("conversation=conv-direct");
    render(<ConnectWorkspace />);

    expect((await screen.findAllByText("Hello from Sara")).length).toBeGreaterThan(0);
    expect(await screen.findByRole("heading", { name: "Sara Das" })).toBeInTheDocument();

    await waitFor(() => expect(rt.fns.subscribe).toHaveBeenCalledWith("conv-direct"));

    const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
    await waitFor(() => {
      const readCall = fetchMock.mock.calls.find((call) =>
        String(call[0]).includes("/connect/conversations/conv-direct/read"),
      );
      expect(readCall).toBeTruthy();
      expect(JSON.parse(String((readCall?.[1] as RequestInit).body))).toEqual({ sequence: "5" });
    });
  });

  it("opens a conversation selected from the sidebar", async () => {
    render(<ConnectWorkspace />);

    const sidebar = screen.getByRole("complementary", { name: "Connect navigation" });
    const row = (await within(sidebar).findByText("Sara Das")).closest("button");
    fireEvent.click(row as HTMLElement);

    const log = await screen.findByRole("log", undefined, { timeout: 5_000 });
    expect(await within(log).findByText("Hello from Sara")).toBeInTheDocument();
    expect(rt.fns.replace).toHaveBeenCalledWith("/connect?conversation=conv-direct", {
      scroll: false,
    });
  });

  it("joins a discoverable channel from its preview and then loads it", async () => {
    render(<ConnectWorkspace />);

    const sidebar = screen.getByRole("complementary", { name: "Connect navigation" });
    const row = (await within(sidebar).findByText("compliance")).closest("button");
    fireEvent.click(row as HTMLElement);

    expect(await screen.findByText("Join #compliance?")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Join channel" }));

    expect(await screen.findByText("No messages yet")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "compliance", level: 2 })).toBeInTheDocument();

    const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
    expect(
      fetchMock.mock.calls.some((call) =>
        String(call[0]).includes("/connect/conversations/conv-discover/messages"),
      ),
    ).toBe(true);
  });

  it("sends through REST when live delivery is unavailable", async () => {
    rt.params = new URLSearchParams("conversation=conv-direct");
    render(<ConnectWorkspace />);
    await screen.findAllByText("Hello from Sara");

    fireEvent.change(screen.getByLabelText("Message text"), { target: { value: "New message" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => {
      expect(screen.getAllByText("New message")).toHaveLength(1);
    });

    expect(rt.fns.sendMessage).toHaveBeenCalledTimes(1);
    expect(router.sentClientIds).toHaveLength(1);
  });

  it("keeps a failed send visible and retries with the same client message id", async () => {
    router.failNextSend = true;
    rt.params = new URLSearchParams("conversation=conv-direct");
    render(<ConnectWorkspace />);
    await screen.findAllByText("Hello from Sara");

    fireEvent.change(screen.getByLabelText("Message text"), { target: { value: "Retry me" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByRole("button", { name: "Retry" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
      expect(screen.getAllByText("Retry me")).toHaveLength(1);
    });

    expect(router.sentClientIds).toHaveLength(2);
    expect(router.sentClientIds[0]).toBe(router.sentClientIds[1]);
    expect(router.sentClientIds[0]).not.toHaveLength(0);
  });

  it("deduplicates a repeated real-time message event", async () => {
    rt.params = new URLSearchParams("conversation=conv-direct");
    render(<ConnectWorkspace />);
    await screen.findAllByText("Hello from Sara");

    const liveMessage = {
      id: "m-rt",
      conversationId: "conv-direct",
      sequence: "6",
      body: "Live note",
      author: peer,
      clientMessageId: null,
      createdAt: "2026-12-14T10:02:00.000Z",
      reactions: [],
    };

    act(() => {
      rt.emit("message:created", { conversationId: "conv-direct", message: liveMessage });
      rt.emit("message:created", { conversationId: "conv-direct", message: liveMessage });
    });

    expect(within(screen.getByRole("log")).getAllByText("Live note")).toHaveLength(1);
  });

  it("closes a revoked conversation and states that it is unavailable", async () => {
    rt.params = new URLSearchParams("conversation=conv-direct");
    render(<ConnectWorkspace />);
    await screen.findAllByText("Hello from Sara");

    act(() => {
      rt.emit("conversation:updated", { conversationId: "conv-direct", available: false });
    });

    expect(
      (await screen.findAllByText(/no longer available to your account/i)).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Conversation unavailable")).toBeInTheDocument();
    expect(screen.queryByText("Hello from Sara")).toBeNull();
  });

  it("renders typing names from real-time state", async () => {
    rt.state.typingIds = ["peer-1"];
    rt.params = new URLSearchParams("conversation=conv-direct");
    render(<ConnectWorkspace />);

    expect(await screen.findByText("Sara Das is typing…")).toBeInTheDocument();
  });

  it("refreshes authoritative state and catches up after a reconnect", async () => {
    rt.params = new URLSearchParams("conversation=conv-direct");
    const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
    render(<ConnectWorkspace />);
    await screen.findAllByText("Hello from Sara");

    act(() => rt.setConnectionState("RECONNECTING"));
    act(() => rt.setConnectionState("ONLINE"));

    await waitFor(() => {
      const catchUp = fetchMock.mock.calls.find((call) => {
        const url = String(call[0]);
        return (
          url.includes("/connect/conversations/conv-direct/messages?") && url.includes("after=5")
        );
      });
      expect(catchUp).toBeTruthy();
    });
  });

  it("unsubscribes from the room on unmount", async () => {
    rt.params = new URLSearchParams("conversation=conv-direct");
    const view = render(<ConnectWorkspace />);
    await screen.findAllByText("Hello from Sara");
    await waitFor(() => expect(rt.fns.subscribe).toHaveBeenCalledWith("conv-direct"));

    view.unmount();

    expect(rt.fns.unsubscribe).toHaveBeenCalledWith("conv-direct");
  });

  it("does not open a Super Admin TEAM channel that was created without participation", async () => {
    render(<ConnectWorkspace />);

    fireEvent.click(screen.getByText("Create or manage").closest("button") as HTMLElement);

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "team-ops" } });

    await waitFor(() => expect(screen.getByRole("option", { name: "Team" })).toBeEnabled());
    fireEvent.change(screen.getByLabelText("Visibility"), { target: { value: "TEAM" } });

    await screen.findByLabelText("Team");
    await screen.findByRole("option", { name: "Operations" });
    fireEvent.change(screen.getByLabelText("Team"), { target: { value: "team-1" } });

    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Create channel" }));

    expect(await screen.findByText(/You are not a participant/i)).toBeInTheDocument();
    expect(screen.getByText(/Sara Das is its operational owner/i)).toBeInTheDocument();
    expect(screen.getByText("Select a conversation")).toBeInTheDocument();
  });
});
