import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import type { OperixViewer } from "@/types/auth";
import type {
  AssistantConversation,
  AssistantMessage,
  SendAssistantMessageResponse,
} from "@/features/open-ops";
import { useOpenOpsWorkspace } from "@/features/open-ops";

const mocks = vi.hoisted(() => ({
  createConversation: vi.fn(),
  listConversations: vi.fn(),
  getConversation: vi.fn(),
  renameConversation: vi.fn(),
  deleteConversation: vi.fn(),
  listMessages: vi.fn(),
  sendMessage: vi.fn(),
}));

vi.mock("@/features/open-ops/api/open-ops.api", () => ({ openOpsApi: mocks }));

const VIEWER: OperixViewer = {
  userId: "user-1",
  role: "ADMIN",
  status: "ACTIVE",
  scope: { type: "ADMIN", teamIds: ["team-1"] },
};

const OTHER_VIEWER: OperixViewer = {
  userId: "user-2",
  role: "MEMBER",
  status: "ACTIVE",
  scope: { type: "MEMBER", teamId: "team-2" },
};

const conv = (
  id: string,
  title: string,
  updatedAt: string,
  lastMessageAt: string | null = updatedAt,
): AssistantConversation => ({
  id,
  title,
  createdAt: updatedAt,
  updatedAt,
  lastMessageAt,
});

const message = (
  id: string,
  conversationId: string,
  sequence: number,
  role: "USER" | "ASSISTANT",
  content: string,
  response: AssistantMessage["response"] = null,
): AssistantMessage => ({
  id,
  conversationId,
  sequence,
  role,
  content,
  createdAt: "2026-12-18T08:00:00.000Z",
  response,
});

const answerResponse = (answer: string): NonNullable<AssistantMessage["response"]> => ({
  status: "ANSWERED",
  answer,
  clarification: null,
  highlights: [],
  references: { tasks: [], operations: null },
  confidence: "HIGH",
  limitations: [],
  meta: {
    provider: "gemini",
    model: "gemini-test",
    attempts: 1,
    latencyMs: 10,
    intent: "TASK_QUERY",
  },
});

const page = <T>(data: T[], pageNumber = 1, totalPages = 1, total = data.length) => ({
  data,
  meta: { page: pageNumber, limit: 30, total, totalPages },
});

const apiError = (code: string, status: number, details: unknown = null) =>
  new OperixApiError("safe backend message", { status, code, details });

describe("useOpenOpsWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listConversations.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    mocks.listMessages.mockResolvedValue(page([]));
  });

  it("loads the list, auto-selects the newest conversation and uses latest message pagination", async () => {
    const newest = conv("conv-1", "Overdue work", "2026-12-18T09:00:00.000Z");
    const older = conv("conv-2", "Urgent Tasks", "2026-12-18T08:00:00.000Z");
    const latestPage = page(
      [
        message("m3", "conv-1", 3, "USER", "And the urgent ones?"),
        message(
          "m4",
          "conv-1",
          4,
          "ASSISTANT",
          "Two urgent Tasks.",
          answerResponse("Two urgent Tasks."),
        ),
      ],
      2,
      2,
      4,
    );
    const firstParameterPage = page(
      [
        message("m1", "conv-1", 1, "USER", "Show overdue Tasks"),
        message(
          "m2",
          "conv-1",
          2,
          "ASSISTANT",
          "One overdue Task.",
          answerResponse("One overdue Task."),
        ),
      ],
      1,
      2,
      4,
    );
    mocks.listConversations.mockResolvedValue({
      data: [newest, older],
      meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
    });
    mocks.getConversation.mockResolvedValue(newest);
    mocks.listMessages.mockImplementation((_id: string, params: { page: number; limit: number }) =>
      Promise.resolve(params.page === 1 ? firstParameterPage : latestPage),
    );

    const onConversationChange = vi.fn();
    const { result } = renderHook(() =>
      useOpenOpsWorkspace({ viewer: VIEWER, onConversationChange }),
    );

    await waitFor(() => expect(result.current.messages).toHaveLength(2));
    expect(result.current.conversations.map((item) => item.id)).toEqual(["conv-1", "conv-2"]);
    expect(mocks.getConversation).toHaveBeenCalledWith("conv-1", expect.any(Object));
    expect(result.current.selectedConversationId).toBe("conv-1");
    expect(result.current.messages.map((item) => item.sequence)).toEqual([3, 4]);
    expect(result.current.hasOlderMessages).toBe(true);
    expect(mocks.listMessages).toHaveBeenNthCalledWith(
      1,
      "conv-1",
      { page: 1, limit: 30 },
      expect.any(Object),
    );
    expect(mocks.listMessages).toHaveBeenNthCalledWith(
      2,
      "conv-1",
      { page: 2, limit: 30 },
      expect.any(Object),
    );

    await act(async () => {
      await result.current.loadOlderMessages();
    });
    expect(result.current.messages.map((item) => item.sequence)).toEqual([1, 2, 3, 4]);
    expect(result.current.hasOlderMessages).toBe(false);
    expect(mocks.listMessages).toHaveBeenLastCalledWith(
      "conv-1",
      { page: 1, limit: 30 },
      expect.any(Object),
    );
  });

  it("does not create any conversation on mount when history is empty", async () => {
    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));

    await waitFor(() => expect(result.current.listStatus).toBe("ready"));
    expect(result.current.conversations).toEqual([]);
    expect(result.current.selectedConversationId).toBeNull();
    expect(mocks.createConversation).not.toHaveBeenCalled();
    expect(mocks.getConversation).not.toHaveBeenCalled();
  });

  it("pages older conversations without reordering or duplicating entries", async () => {
    const first = conv("conv-1", "First", "2026-12-18T09:00:00.000Z");
    const second = conv("conv-2", "Second", "2026-12-18T08:00:00.000Z");
    const third = conv("conv-3", "Third", "2026-12-17T08:00:00.000Z");
    mocks.listConversations
      .mockResolvedValueOnce({
        data: [first, second],
        meta: { page: 1, limit: 20, total: 3, totalPages: 2 },
      })
      .mockResolvedValueOnce({
        data: [third],
        meta: { page: 2, limit: 20, total: 3, totalPages: 2 },
      });
    mocks.getConversation.mockResolvedValue(first);

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.listStatus).toBe("ready"));
    expect(result.current.hasMoreConversations).toBe(true);

    await act(async () => {
      await result.current.loadMoreConversations();
    });

    expect(result.current.conversations.map((item) => item.id)).toEqual([
      "conv-1",
      "conv-2",
      "conv-3",
    ]);
    expect(result.current.listMeta).toEqual({ page: 2, limit: 20, total: 3, totalPages: 2 });
    expect(mocks.listConversations).toHaveBeenLastCalledWith(
      { page: 2, limit: 20 },
      expect.any(Object),
    );
  });

  it("creates a conversation only through the explicit action and selects it", async () => {
    const created = conv("conv-new", "New conversation", "2026-12-18T10:00:00.000Z", null);
    mocks.createConversation.mockResolvedValue(created);
    const onConversationChange = vi.fn();

    const { result } = renderHook(() =>
      useOpenOpsWorkspace({ viewer: VIEWER, onConversationChange }),
    );
    await waitFor(() => expect(result.current.listStatus).toBe("ready"));

    let returned: AssistantConversation | null = null;
    await act(async () => {
      returned = await result.current.createConversation();
    });

    expect(returned).toEqual(created);
    expect(mocks.createConversation).toHaveBeenCalledTimes(1);
    expect(mocks.createConversation).toHaveBeenCalledWith({});
    expect(result.current.selectedConversationId).toBe("conv-new");
    expect(result.current.conversations[0]?.id).toBe("conv-new");
    expect(result.current.messages).toEqual([]);
    expect(onConversationChange).toHaveBeenCalledWith("conv-new");
  });

  it("sends from the new-chat state, persists the returned pair and clears the draft", async () => {
    const created = conv("conv-new", "New conversation", "2026-12-18T10:00:00.000Z", null);
    const userMessage = message("m1", "conv-new", 1, "USER", "Show my urgent Tasks");
    const assistantMessage = message(
      "m2",
      "conv-new",
      2,
      "ASSISTANT",
      "One urgent Task.",
      answerResponse("One urgent Task."),
    );
    const response: SendAssistantMessageResponse = {
      conversation: conv("conv-new", "New conversation", "2026-12-18T10:01:00.000Z"),
      userMessage,
      assistantMessage,
    };
    mocks.createConversation.mockResolvedValue(created);
    mocks.sendMessage.mockResolvedValue(response);

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.listStatus).toBe("ready"));

    act(() => result.current.setDraft("Show my urgent Tasks"));
    expect(result.current.draft).toBe("Show my urgent Tasks");

    await act(async () => {
      await result.current.sendMessage();
    });

    expect(mocks.createConversation).toHaveBeenCalledTimes(1);
    expect(mocks.sendMessage).toHaveBeenCalledWith("conv-new", {
      content: "Show my urgent Tasks",
    });
    expect(result.current.selectedConversationId).toBe("conv-new");
    expect(result.current.messages.map((item) => item.id)).toEqual(["m1", "m2"]);
    expect(result.current.draft).toBe("");
    expect(result.current.sending).toBe(false);
    expect(result.current.pendingTurn).toBeNull();
    expect(result.current.sendError).toBeNull();
  });

  it("reconciles multi-turn sends by public id and preserves sequence order", async () => {
    const conversation = conv("conv-1", "Tasks", "2026-12-18T09:00:00.000Z");
    mocks.listConversations.mockResolvedValue({
      data: [conversation],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.getConversation.mockResolvedValue(conversation);
    mocks.listMessages.mockResolvedValue(
      page([
        message("m1", "conv-1", 1, "USER", "First"),
        message("m2", "conv-1", 2, "ASSISTANT", "Answer", answerResponse("Answer")),
      ]),
    );
    const secondUser = message("m3", "conv-1", 3, "USER", "Second");
    const secondAssistant = message(
      "m4",
      "conv-1",
      4,
      "ASSISTANT",
      "Answer two",
      answerResponse("Answer two"),
    );
    mocks.sendMessage.mockResolvedValue({
      conversation: conv("conv-1", "Tasks", "2026-12-18T09:05:00.000Z"),
      userMessage: secondUser,
      assistantMessage: secondAssistant,
    });

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.messages).toHaveLength(2));

    act(() => result.current.setDraft("Second"));
    await act(async () => {
      await result.current.sendMessage();
    });

    expect(result.current.messages.map((item) => item.sequence)).toEqual([1, 2, 3, 4]);
    expect(new Set(result.current.messages.map((item) => item.id)).size).toBe(4);
    expect(result.current.draft).toBe("");
  });

  it("keeps the draft and appends no assistant answer when a send fails, then retries safely", async () => {
    const conversation = conv("conv-1", "Tasks", "2026-12-18T09:00:00.000Z");
    mocks.listConversations.mockResolvedValue({
      data: [conversation],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.getConversation.mockResolvedValue(conversation);
    mocks.listMessages.mockResolvedValue(page([message("m1", "conv-1", 1, "USER", "First")]));
    mocks.sendMessage.mockRejectedValueOnce(apiError("AI_TIMEOUT", 503)).mockResolvedValueOnce({
      conversation: conv("conv-1", "Tasks", "2026-12-18T09:02:00.000Z"),
      userMessage: message("m2", "conv-1", 2, "USER", "Retry me"),
      assistantMessage: message(
        "m3",
        "conv-1",
        3,
        "ASSISTANT",
        "Recovered answer",
        answerResponse("Recovered answer"),
      ),
    });

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.messages).toHaveLength(1));

    act(() => result.current.setDraft("Retry me"));
    await act(async () => {
      await result.current.sendMessage();
    });

    expect(result.current.sendError).toMatch(/took too long/i);
    expect(result.current.draft).toBe("Retry me");
    expect(result.current.messages).toHaveLength(1);
    expect(result.current.sending).toBe(false);

    await act(async () => {
      await result.current.retrySend();
    });

    expect(result.current.sendError).toBeNull();
    expect(result.current.draft).toBe("");
    expect(result.current.messages.map((item) => item.id)).toEqual(["m1", "m2", "m3"]);
  });

  it("prevents duplicate sends while one request is pending", async () => {
    const conversation = conv("conv-1", "Tasks", "2026-12-18T09:00:00.000Z");
    mocks.listConversations.mockResolvedValue({
      data: [conversation],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.getConversation.mockResolvedValue(conversation);
    mocks.listMessages.mockResolvedValue(page([]));
    let resolveSend: ((value: SendAssistantMessageResponse) => void) | null = null;
    mocks.sendMessage.mockImplementation(
      () =>
        new Promise<SendAssistantMessageResponse>((resolve) => {
          resolveSend = resolve;
        }),
    );

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.selectedConversationId).toBe("conv-1"));

    act(() => result.current.setDraft("Only once"));
    act(() => {
      void result.current.sendMessage();
      void result.current.sendMessage();
    });

    expect(result.current.sending).toBe(true);
    expect(mocks.sendMessage).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveSend?.({
        conversation,
        userMessage: message("m1", "conv-1", 1, "USER", "Only once"),
        assistantMessage: message("m2", "conv-1", 2, "ASSISTANT", "Done", answerResponse("Done")),
      });
    });

    expect(result.current.sending).toBe(false);
    expect(result.current.messages).toHaveLength(2);
  });

  it("ignores a stale send response after the viewer switches conversations", async () => {
    const first = conv("conv-1", "First", "2026-12-18T09:00:00.000Z");
    const second = conv("conv-2", "Second", "2026-12-18T08:00:00.000Z");
    mocks.listConversations.mockResolvedValue({
      data: [first, second],
      meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
    });
    mocks.getConversation.mockImplementation((id: string) =>
      Promise.resolve(id === "conv-1" ? first : second),
    );
    mocks.listMessages.mockImplementation((id: string) =>
      Promise.resolve(
        page([
          message(
            id === "conv-1" ? "m-first" : "m-second",
            id,
            1,
            "ASSISTANT",
            id === "conv-1" ? "First answer" : "Second answer",
            answerResponse(id === "conv-1" ? "First answer" : "Second answer"),
          ),
        ]),
      ),
    );
    let resolveSend: ((value: SendAssistantMessageResponse) => void) | null = null;
    mocks.sendMessage.mockImplementation(
      () =>
        new Promise<SendAssistantMessageResponse>((resolve) => {
          resolveSend = resolve;
        }),
    );

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.messages[0]?.id).toBe("m-first"));

    act(() => result.current.setDraft("Ask in first"));
    act(() => {
      void result.current.sendMessage();
    });
    expect(result.current.sending).toBe(true);

    act(() => result.current.selectConversation("conv-2"));
    await waitFor(() => expect(result.current.selectedConversationId).toBe("conv-2"));
    await waitFor(() => expect(result.current.messages[0]?.id).toBe("m-second"));

    await act(async () => {
      resolveSend?.({
        conversation: first,
        userMessage: message("m-new-user", "conv-1", 2, "USER", "Ask in first"),
        assistantMessage: message(
          "m-new-assistant",
          "conv-1",
          3,
          "ASSISTANT",
          "First reply",
          answerResponse("First reply"),
        ),
      });
    });

    expect(result.current.selectedConversationId).toBe("conv-2");
    expect(result.current.messages.map((item) => item.id)).toEqual(["m-second"]);
    expect(result.current.conversations.find((item) => item.id === "conv-1")).toBeTruthy();
  });

  it("retains drafts after a failed first send in a newly created conversation", async () => {
    const created = conv("conv-new", "New conversation", "2026-12-18T10:00:00.000Z", null);
    mocks.createConversation.mockResolvedValue(created);
    mocks.sendMessage.mockRejectedValueOnce(apiError("AI_DISABLED", 503));

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.listStatus).toBe("ready"));

    act(() => result.current.setDraft("Show overdue Tasks"));
    await act(async () => {
      await result.current.sendMessage();
    });

    expect(result.current.selectedConversationId).toBe("conv-new");
    expect(result.current.draft).toBe("Show overdue Tasks");
    expect(result.current.sendError).toMatch(/turned off/i);
    expect(result.current.messages).toEqual([]);
  });

  it("maps throttling, stores Retry-After wait and blocks duplicate attempts", async () => {
    const conversation = conv("conv-1", "Tasks", "2026-12-18T09:00:00.000Z");
    mocks.listConversations.mockResolvedValue({
      data: [conversation],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.getConversation.mockResolvedValue(conversation);
    mocks.listMessages.mockResolvedValue(page([]));
    mocks.sendMessage.mockRejectedValue(apiError("RATE_LIMITED", 429, { retryAfter: 45 }));

    const { result, unmount } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.selectedConversationId).toBe("conv-1"));

    act(() => result.current.setDraft("Ask too often"));
    await act(async () => {
      await result.current.sendMessage();
    });

    expect(result.current.sendError).toContain("45 seconds");
    expect(result.current.rateLimitRemaining).toBeGreaterThan(0);
    expect(result.current.draft).toBe("Ask too often");

    await act(async () => {
      const sent = await result.current.sendMessage();
      expect(sent).toBe(false);
    });
    expect(mocks.sendMessage).toHaveBeenCalledTimes(1);
    unmount();
  });

  it("renames and deletes owned conversations and selects a surviving conversation", async () => {
    const first = conv("conv-1", "First", "2026-12-18T09:00:00.000Z");
    const second = conv("conv-2", "Second", "2026-12-18T08:00:00.000Z");
    mocks.listConversations.mockResolvedValue({
      data: [first, second],
      meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
    });
    mocks.getConversation.mockImplementation((id: string) =>
      Promise.resolve(id === "conv-1" ? first : second),
    );
    mocks.listMessages.mockResolvedValue(page([]));
    const renamed = conv("conv-1", "Renamed conversation", "2026-12-18T09:05:00.000Z");
    mocks.renameConversation.mockResolvedValue(renamed);
    mocks.deleteConversation.mockResolvedValue({ id: "conv-1", deleted: true });

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.selectedConversationId).toBe("conv-1"));

    await act(async () => {
      const ok = await result.current.renameConversation("conv-1", "  Renamed conversation  ");
      expect(ok).toBe(true);
    });
    expect(mocks.renameConversation).toHaveBeenCalledWith("conv-1", {
      title: "Renamed conversation",
    });
    expect(result.current.conversations[0]?.title).toBe("Renamed conversation");
    expect(result.current.notice).toBe("Conversation renamed.");

    await act(async () => {
      const ok = await result.current.deleteConversation("conv-1");
      expect(ok).toBe(true);
    });
    expect(mocks.deleteConversation).toHaveBeenCalledWith("conv-1");
    expect(result.current.conversations.map((item) => item.id)).toEqual(["conv-2"]);
    await waitFor(() => expect(result.current.selectedConversationId).toBe("conv-2"));
    expect(result.current.notice).toBe("Conversation deleted.");
  });

  it("clears selection when the last conversation is deleted", async () => {
    const only = conv("conv-1", "Only", "2026-12-18T09:00:00.000Z");
    mocks.listConversations.mockResolvedValue({
      data: [only],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.getConversation.mockResolvedValue(only);
    mocks.listMessages.mockResolvedValue(page([]));
    mocks.deleteConversation.mockResolvedValue({ id: "conv-1", deleted: true });

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.selectedConversationId).toBe("conv-1"));

    await act(async () => {
      await result.current.deleteConversation("conv-1");
    });

    expect(result.current.selectedConversationId).toBeNull();
    expect(result.current.conversations).toEqual([]);
    expect(result.current.messages).toEqual([]);
  });

  it("handles missing or inaccessible conversation identifiers as unavailable", async () => {
    mocks.getConversation.mockRejectedValue(apiError("ASSISTANT_CONVERSATION_NOT_FOUND", 404));

    const { result } = renderHook(() =>
      useOpenOpsWorkspace({ viewer: VIEWER, initialConversationId: "foreign-uuid" }),
    );

    await waitFor(() => expect(result.current.notice).toMatch(/not available/i));
    expect(result.current.selectedConversationId).toBeNull();
    expect(result.current.messages).toEqual([]);
    expect(result.current.conversationError).toBeNull();
  });

  it("clears all viewer-specific state when the authenticated identity changes", async () => {
    const first = conv("conv-a", "User A private", "2026-12-18T09:00:00.000Z");
    const second = conv("conv-b", "User B private", "2026-12-18T08:00:00.000Z");
    mocks.listConversations
      .mockResolvedValueOnce({
        data: [first],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        data: [second],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      });
    mocks.getConversation.mockImplementation((id: string) =>
      Promise.resolve(id === "conv-a" ? first : second),
    );
    mocks.listMessages.mockImplementation((id: string) =>
      Promise.resolve(
        page([
          message(
            id === "conv-a" ? "m-a" : "m-b",
            id,
            1,
            "ASSISTANT",
            id === "conv-a" ? "A answer" : "B answer",
            answerResponse(id === "conv-a" ? "A answer" : "B answer"),
          ),
        ]),
      ),
    );

    const { result, rerender } = renderHook(({ viewer }) => useOpenOpsWorkspace({ viewer }), {
      initialProps: { viewer: VIEWER },
    });
    await waitFor(() => expect(result.current.messages[0]?.id).toBe("m-a"));

    rerender({ viewer: OTHER_VIEWER });
    await waitFor(() => expect(result.current.messages[0]?.id).toBe("m-b"));

    expect(result.current.selectedConversationId).toBe("conv-b");
    expect(result.current.conversations.map((item) => item.id)).toEqual(["conv-b"]);
    expect(result.current.conversations.some((item) => item.id === "conv-a")).toBe(false);
  });

  it("does not query or expose conversations for a suspended account", async () => {
    const { result } = renderHook(() =>
      useOpenOpsWorkspace({ viewer: { ...VIEWER, status: "SUSPENDED" } }),
    );

    await waitFor(() => expect(result.current.listStatus).toBe("idle"));
    expect(mocks.listConversations).not.toHaveBeenCalled();
    expect(result.current.conversations).toEqual([]);
    expect(result.current.selectedConversationId).toBeNull();
  });

  it("rejects invalid rename titles without calling the API", async () => {
    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.listStatus).toBe("ready"));

    await act(async () => {
      const ok = await result.current.renameConversation("conv-1", "   ");
      expect(ok).toBe(false);
    });
    expect(result.current.actionError).toBe("Enter a title.");
    expect(mocks.renameConversation).not.toHaveBeenCalled();
  });

  it("allows retrying older message history after a transient failure", async () => {
    const conversation = conv("conv-1", "Long history", "2026-12-18T09:00:00.000Z");
    mocks.listConversations.mockResolvedValue({
      data: [conversation],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.getConversation.mockResolvedValue(conversation);
    const olderPage = page(
      [
        message("m1", "conv-1", 1, "USER", "Old question"),
        message("m2", "conv-1", 2, "ASSISTANT", "Old answer", answerResponse("Old answer")),
      ],
      1,
      2,
      4,
    );
    const latestPage = page(
      [
        message("m3", "conv-1", 3, "USER", "New question"),
        message("m4", "conv-1", 4, "ASSISTANT", "New answer", answerResponse("New answer")),
      ],
      2,
      2,
      4,
    );
    mocks.listMessages
      .mockResolvedValueOnce(olderPage)
      .mockResolvedValueOnce(latestPage)
      .mockRejectedValueOnce(apiError("NETWORK_ERROR", 0))
      .mockResolvedValueOnce(olderPage);

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.messages.map((m) => m.id)).toEqual(["m3", "m4"]));

    await act(async () => {
      await result.current.loadOlderMessages();
    });
    expect(result.current.olderMessagesError).toMatch(/Unable to reach Operix/i);
    expect(result.current.messages.map((m) => m.id)).toEqual(["m3", "m4"]);

    await act(async () => {
      await result.current.loadOlderMessages();
    });
    expect(result.current.olderMessagesError).toBeNull();
    expect(result.current.messages.map((m) => m.id)).toEqual(["m1", "m2", "m3", "m4"]);
  });

  it("handles a provider/invalid-response error map when sending to an existing conversation", async () => {
    const conversation = conv("conv-1", "Tasks", "2026-12-18T09:00:00.000Z");
    mocks.listConversations.mockResolvedValue({
      data: [conversation],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.getConversation.mockResolvedValue(conversation);
    mocks.listMessages.mockResolvedValue(page([]));
    mocks.sendMessage.mockRejectedValueOnce(apiError("AI_RESPONSE_INVALID", 502));

    const { result } = renderHook(() => useOpenOpsWorkspace({ viewer: VIEWER }));
    await waitFor(() => expect(result.current.selectedConversationId).toBe("conv-1"));

    act(() => result.current.setDraft("Question"));
    await act(async () => {
      await result.current.sendMessage();
    });

    expect(result.current.sendError).toMatch(/could not answer that reliably/i);
    expect(result.current.draft).toBe("Question");
  });
});
