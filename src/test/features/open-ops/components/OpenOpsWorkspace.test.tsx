import React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OperixViewer, UserRole } from "@/types/auth";
import type { AskOperixResponse } from "@/features/assistant";
import { OpenOpsWorkspace } from "@/features/open-ops";
import type { AssistantMessage } from "@/features/open-ops";

/* ------------------------------------------------------------------ */
/* Auth and navigation mocks                                           */
/* ------------------------------------------------------------------ */

const auth = vi.hoisted(() => ({
  viewer: null as OperixViewer | null,
  role: "ADMIN" as UserRole,
  profileName: "Avijit Dey",
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    viewer: auth.viewer,
    profile: {
      id: auth.viewer?.userId ?? "viewer-1",
      name: auth.profileName,
      email: "a@example.test",
      image: null,
    },
    role: auth.viewer?.role ?? null,
    status: auth.viewer?.status ?? null,
    scope: auth.viewer?.scope ?? null,
    isAuthenticated: Boolean(auth.viewer),
    isLoading: false,
    hydrationStatus: auth.viewer ? "AUTHENTICATED" : "UNAUTHENTICATED",
    hydrationError: null,
    signIn: vi.fn(),
    signOut: vi.fn(),
    retryHydration: vi.fn(),
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: auth.replace }),
  useSearchParams: () => auth.searchParams,
}));

/* ------------------------------------------------------------------ */
/* Contract fixtures                                                   */
/* ------------------------------------------------------------------ */

const CONV_1 = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Q3 Operations Summary",
  createdAt: "2026-12-18T08:00:00.000Z",
  updatedAt: "2026-12-18T10:24:00.000Z",
  lastMessageAt: "2026-12-18T10:24:00.000Z",
};

const CONV_2 = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "Inventory Risk Analysis",
  createdAt: "2026-12-17T08:00:00.000Z",
  updatedAt: "2026-12-17T09:15:00.000Z",
  lastMessageAt: "2026-12-17T09:15:00.000Z",
};

const answer = (text: string, overrides: Partial<AskOperixResponse> = {}): AskOperixResponse => ({
  status: "ANSWERED",
  answer: text,
  clarification: null,
  highlights: [],
  references: { tasks: [], operations: null },
  confidence: "HIGH",
  limitations: [],
  meta: {
    provider: "gemini",
    model: "gemini-test",
    attempts: 1,
    latencyMs: 12,
    intent: "TASK_QUERY",
  },
  ...overrides,
});

const userMessage = (
  id: string,
  conversationId: string,
  sequence: number,
  content: string,
  createdAt = "2026-12-18T10:24:00.000Z",
) => ({
  id,
  conversationId,
  sequence,
  role: "USER" as const,
  content,
  createdAt,
  response: null,
});

const assistantMessage = (
  id: string,
  conversationId: string,
  sequence: number,
  content: string,
  response: AskOperixResponse,
  createdAt = "2026-12-18T10:24:00.000Z",
) => ({
  id,
  conversationId,
  sequence,
  role: "ASSISTANT" as const,
  content,
  createdAt,
  response,
});

const page = <T,>(data: T[], pageNumber = 1, totalPages = 1, total = data.length, limit = 20) => ({
  data,
  meta: { page: pageNumber, limit, total, totalPages },
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

/* ------------------------------------------------------------------ */
/* Stateful fetch router                                               */
/* ------------------------------------------------------------------ */

interface FakeConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string | null;
  messages?: AssistantMessage[];
  totalMessages?: number;
}

interface RouterState {
  conversations: FakeConversation[];
  deletedIds: string[];
  calls: Array<{ method: string; path: string; query: URLSearchParams; body: unknown }>;
  errors: Record<string, { status: number; code: string; details?: unknown }>;
  pendingConversations?: Promise<Response>;
  sendResponses: Array<{ status: number; body: unknown }>;
  messagePageSize?: number;
}

let router: RouterState;

const installFetch = () => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const method = (init?.method ?? "GET").toUpperCase();
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    router.calls.push({ method, path: url.pathname, query: url.searchParams, body });

    if (url.pathname.endsWith("/assistant/conversations") && method === "GET") {
      if (router.pendingConversations) return router.pendingConversations;
      const pageNumber = Number(url.searchParams.get("page") ?? "1");
      const limit = Number(url.searchParams.get("limit") ?? "20");
      const start = (pageNumber - 1) * limit;
      const data = router.conversations
        .filter((item) => !router.deletedIds.includes(item.id))
        .slice(start, start + limit)
        .map(summaryOf);
      const total = router.conversations.filter(
        (item) => !router.deletedIds.includes(item.id),
      ).length;
      return json(page(data, pageNumber, Math.ceil(total / limit), total, limit));
    }

    if (url.pathname.endsWith("/assistant/conversations") && method === "POST") {
      const errorKey = "POST /assistant/conversations";
      if (router.errors[errorKey]) {
        const error = router.errors[errorKey];
        return json(
          { success: false, message: "error", code: error.code, details: error.details ?? null },
          error.status,
        );
      }
      const title = (body as { title?: string } | undefined)?.title ?? "New conversation";
      const created: FakeConversation = {
        id: "33333333-3333-4333-8333-333333333333",
        title,
        createdAt: "2026-12-18T11:00:00.000Z",
        updatedAt: "2026-12-18T11:00:00.000Z",
        lastMessageAt: null,
        messages: [],
      };
      router.conversations = [created, ...router.conversations];
      return json(summaryOf(created), 201);
    }

    const conversationMatch = url.pathname.match(
      /\/assistant\/conversations\/([^/]+)(?:\/(messages))?$/,
    );
    if (conversationMatch) {
      const id = decodeURIComponent(conversationMatch[1] ?? "");
      const isMessages = Boolean(conversationMatch[2]);
      const conversation = router.conversations.find((item) => item.id === id);

      if (isMessages && method === "GET") {
        if (!conversation || router.deletedIds.includes(id)) {
          return json(
            {
              success: false,
              message: "Not found",
              code: "ASSISTANT_CONVERSATION_NOT_FOUND",
              details: null,
            },
            404,
          );
        }
        const messages = (conversation.messages ?? []).filter((item) => item.conversationId === id);
        const pageNumber = Number(url.searchParams.get("page") ?? "1");
        const limit = Number(url.searchParams.get("limit") ?? "30");
        const start = (pageNumber - 1) * limit;
        const data = messages.slice(start, start + limit);
        return json(
          page(data, pageNumber, Math.ceil(messages.length / limit), messages.length, limit),
        );
      }

      if (isMessages && method === "POST") {
        if (router.errors["POST messages"]) {
          const error = router.errors["POST messages"];
          return json(
            { success: false, message: "error", code: error.code, details: error.details ?? null },
            error.status,
          );
        }
        if (!conversation || router.deletedIds.includes(id)) {
          return json(
            {
              success: false,
              message: "Not found",
              code: "ASSISTANT_CONVERSATION_NOT_FOUND",
              details: null,
            },
            404,
          );
        }
        const content = (body as { content: string }).content;
        const existing = conversation.messages ?? [];
        const nextSequence = existing.length + 1;
        const nextUser = userMessage(
          `u-${nextSequence}`,
          id,
          nextSequence,
          content,
          "2026-12-18T11:05:00.000Z",
        );
        const nextAssistant = assistantMessage(
          `a-${nextSequence + 1}`,
          id,
          nextSequence + 1,
          `Answer to ${content}`,
          answer(`Answer to ${content}`),
          "2026-12-18T11:05:00.000Z",
        );
        conversation.messages = [...existing, nextUser, nextAssistant];
        conversation.updatedAt = "2026-12-18T11:05:00.000Z";
        conversation.lastMessageAt = "2026-12-18T11:05:00.000Z";
        return json(
          {
            conversation: summaryOf(conversation),
            userMessage: nextUser,
            assistantMessage: nextAssistant,
          },
          201,
        );
      }

      if (method === "GET") {
        if (!conversation || router.deletedIds.includes(id)) {
          return json(
            {
              success: false,
              message: "Not found",
              code: "ASSISTANT_CONVERSATION_NOT_FOUND",
              details: null,
            },
            404,
          );
        }
        return json(summaryOf(conversation));
      }

      if (method === "PATCH") {
        if (!conversation || router.deletedIds.includes(id)) {
          return json(
            {
              success: false,
              message: "Not found",
              code: "ASSISTANT_CONVERSATION_NOT_FOUND",
              details: null,
            },
            404,
          );
        }
        if (router.errors["PATCH conversation"]) {
          const error = router.errors["PATCH conversation"];
          return json(
            { success: false, message: "error", code: error.code, details: error.details ?? null },
            error.status,
          );
        }
        conversation.title = (body as { title: string }).title;
        conversation.updatedAt = "2026-12-18T12:00:00.000Z";
        return json(summaryOf(conversation));
      }

      if (method === "DELETE") {
        if (url.searchParams.get("confirm") !== "true") {
          return json(
            {
              success: false,
              message: "confirm required",
              code: "VALIDATION_ERROR",
              details: null,
            },
            400,
          );
        }
        if (!conversation || router.deletedIds.includes(id)) {
          return json(
            {
              success: false,
              message: "Not found",
              code: "ASSISTANT_CONVERSATION_NOT_FOUND",
              details: null,
            },
            404,
          );
        }
        if (router.errors["DELETE conversation"]) {
          const error = router.errors["DELETE conversation"];
          return json(
            { success: false, message: "error", code: error.code, details: error.details ?? null },
            error.status,
          );
        }
        router.deletedIds.push(id);
        return json({ id, deleted: true });
      }
    }

    throw new Error(`Unexpected fetch in Open Ops test: ${method} ${url.pathname}`);
  });

  vi.spyOn(globalThis, "fetch").mockImplementation(fetchMock);
  return fetchMock;
};

const cloneConversation = (conversation: FakeConversation): FakeConversation => ({
  ...conversation,
  messages: conversation.messages?.map((item) => ({
    ...item,
    response: item.response
      ? (JSON.parse(JSON.stringify(item.response)) as AskOperixResponse)
      : null,
  })),
});

const summaryOf = (conversation: FakeConversation) => ({
  id: conversation.id,
  title: conversation.title,
  createdAt: conversation.createdAt,
  updatedAt: conversation.updatedAt,
  lastMessageAt: conversation.lastMessageAt,
});

const setupRouter = (conversations: FakeConversation[] = []) => {
  router = {
    conversations: conversations.map(cloneConversation),
    deletedIds: [],
    calls: [],
    errors: {},
    sendResponses: [],
  };
  return router;
};

const setViewer = (role: UserRole = "ADMIN", userId = "viewer-1") => {
  auth.viewer =
    role === "SUPER_ADMIN"
      ? { userId, role, status: "ACTIVE", scope: { type: "GLOBAL" } }
      : role === "ADMIN"
        ? { userId, role, status: "ACTIVE", scope: { type: "ADMIN", teamIds: ["team-1"] } }
        : { userId, role, status: "ACTIVE", scope: { type: "MEMBER", teamId: "team-1" } };
  auth.role = role;
};

const sidebar = (): HTMLElement =>
  screen.getByRole("complementary", { name: "Conversation history" });

const sidebarRow = (title: string): HTMLElement => {
  const titleNode = within(sidebar()).getByText(title);
  const row = titleNode.closest("li");
  if (!row) throw new Error(`Conversation row not found for ${title}`);
  return row;
};

const conversationButton = (title: string): HTMLElement => {
  const titleNode = within(sidebar()).getByText(title);
  const button = titleNode.closest("button");
  if (!button) throw new Error(`Conversation button not found for ${title}`);
  return button;
};

const openMenu = (container: HTMLElement, triggerName: RegExp | string) => {
  const trigger = within(container).getByRole("button", { name: triggerName });
  fireEvent.click(trigger);
  return screen.getByRole("menu");
};

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  auth.replace = vi.fn();
  auth.searchParams = new URLSearchParams();
  auth.profileName = "Avijit Dey";
  setViewer("ADMIN");
  setupRouter();
  installFetch();
});

describe("OpenOpsWorkspace empty state and creation", () => {
  it("shows the approved empty-history composition without creating data", async () => {
    render(<OpenOpsWorkspace />);

    await waitFor(() => expect(screen.getByText("No conversations yet")).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Open Ops" })).toBeInTheDocument();
    expect(screen.getByText("AI Assistant")).toBeInTheDocument();
    expect(
      screen.getByText("Your AI workspace for authorized Operix insights."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Ask Operix/i)).toBeNull();
    expect(screen.getByText("Hello, Avijit")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New Chat" })).toBeInTheDocument();
    expect(
      screen.getAllByText("Task queries and current Operations Snapshot.").length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/Documents|Inventory|Reports|Full Activity/i)).toBeNull();
    expect(screen.queryByText(/advisory and read-only/i)).toBeNull();
    expect(screen.queryByText(/Supported data:/i)).toBeNull();
    expect(
      screen.queryByText(
        "Open Ops is advisory and read-only. Answers use only authorized Operix data and never change records.",
      ),
    ).toBeNull();
    expect(
      screen.queryByText("Supported data: Task queries and current Operations Snapshot."),
    ).toBeNull();

    expect(router.calls.filter((call) => call.method === "POST")).toEqual([]);
    expect(router.calls.some((call) => call.path.endsWith("/messages"))).toBe(false);
  });

  it("creates a conversation with the real endpoint and selects it", async () => {
    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(screen.getByText("No conversations yet")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "New Chat" }));

    await waitFor(() =>
      expect(within(sidebar()).getByText("New conversation")).toBeInTheDocument(),
    );
    const createCall = router.calls.find(
      (call) => call.method === "POST" && call.path.endsWith("/assistant/conversations"),
    );
    expect(createCall?.body).toEqual({});
    expect(document.querySelector("[data-active-conversation-title]")).toHaveTextContent(
      "New conversation",
    );
    expect(auth.replace).toHaveBeenCalledWith(
      expect.stringContaining("/open-ops?conversation=33333333-3333-4333-8333-333333333333"),
    );
  });
});

describe("OpenOpsWorkspace messaging lifecycle", () => {
  it("sends a first message from the new-chat state, reconciles the pair and clears the draft", async () => {
    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(screen.getByText("No conversations yet")).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText("Message Open Ops"), {
      target: { value: "Show my urgent Tasks" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() =>
      expect(screen.getByText("Answer to Show my urgent Tasks")).toBeInTheDocument(),
    );

    const messageCall = router.calls.find(
      (call) => call.method === "POST" && call.path.endsWith("/messages"),
    );
    expect(messageCall?.body).toEqual({ content: "Show my urgent Tasks" });
    expect(
      router.calls.some(
        (call) => call.method === "POST" && call.path.endsWith("/assistant/conversations"),
      ),
    ).toBe(true);
    expect(screen.getByText("Show my urgent Tasks")).toBeInTheDocument();
    expect(screen.getByLabelText("Message Open Ops")).toHaveValue("");
  });

  it("renders a multi-turn conversation in server sequence order", async () => {
    const existing: FakeConversation = {
      ...CONV_1,
      messages: [
        userMessage("m1", CONV_1.id, 1, "First question"),
        assistantMessage("m2", CONV_1.id, 2, "First answer", answer("First answer")),
      ],
    };
    setupRouter([existing]);
    installFetch();

    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(screen.getByText("First answer")).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText("Message Open Ops"), {
      target: { value: "Second question" },
    });
    fireEvent.keyDown(screen.getByLabelText("Message Open Ops"), { key: "Enter" });

    await waitFor(() => expect(screen.getByText("Answer to Second question")).toBeInTheDocument());
    const rendered = Array.from(document.querySelectorAll("[data-message-id]")).map((node) =>
      node.getAttribute("data-message-id"),
    );
    expect(rendered).toEqual(["m1", "m2", "u-3", "a-4"]);
  });

  it("shows structured assistant answer content with authorized Task links and snapshot metadata", async () => {
    const existing: FakeConversation = {
      ...CONV_1,
      messages: [
        userMessage("m1", CONV_1.id, 1, "Show overdue Tasks"),
        assistantMessage(
          "m2",
          CONV_1.id,
          2,
          "Review the overdue Task.",
          answer("Review the overdue Task.", {
            highlights: ["One Task is overdue."],
            references: {
              tasks: [
                {
                  id: "task-public",
                  referenceCode: "TSK-000123",
                  title: "Prepare compliance report",
                  status: "IN_PROGRESS",
                  priority: "HIGH",
                  dueAt: "2026-12-20T10:00:00.000Z",
                },
              ],
              operations: { days: 7, asOf: "2026-12-18T08:00:00.000Z" },
            },
            limitations: ["Uses authorized current data only."],
          }),
        ),
      ],
    };
    setupRouter([existing]);
    installFetch();

    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(screen.getByText("Review the overdue Task.")).toBeInTheDocument());

    expect(screen.getByText("One Task is overdue.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Task" })).toHaveAttribute(
      "href",
      "/tasks/task-public",
    );
    expect(screen.getByText("TSK-000123")).toBeInTheDocument();
    expect(screen.getByText(/7 day view/)).toBeInTheDocument();
    expect(screen.getByText("Uses authorized current data only.")).toBeInTheDocument();
  });

  it("loads existing conversations and switches between them", async () => {
    const first: FakeConversation = {
      ...CONV_1,
      messages: [
        userMessage("m1", CONV_1.id, 1, "Question one"),
        assistantMessage("m2", CONV_1.id, 2, "Answer one", answer("Answer one")),
      ],
    };
    const second: FakeConversation = {
      ...CONV_2,
      messages: [
        userMessage("m3", CONV_2.id, 1, "Question two"),
        assistantMessage("m4", CONV_2.id, 2, "Answer two", answer("Answer two")),
      ],
    };
    setupRouter([first, second]);
    installFetch();

    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(screen.getByText("Answer one")).toBeInTheDocument());

    fireEvent.click(conversationButton("Inventory Risk Analysis"));
    await waitFor(() => expect(screen.getByText("Answer two")).toBeInTheDocument());
    expect(screen.queryByText("Answer one")).toBeNull();
    expect(auth.replace).toHaveBeenCalledWith(`/open-ops?conversation=${CONV_2.id}`);
  });

  it("paginates message history by loading the latest page first and older pages on demand", async () => {
    const manyMessages = Array.from({ length: 45 }, (_, index) => {
      const sequence = index + 1;
      const isUser = sequence % 2 === 1;
      return isUser
        ? userMessage(`m${sequence}`, CONV_1.id, sequence, `User message ${sequence}`)
        : assistantMessage(
            `m${sequence}`,
            CONV_1.id,
            sequence,
            `Assistant message ${sequence}`,
            answer(`Assistant message ${sequence}`),
          );
    });
    setupRouter([{ ...CONV_1, messages: manyMessages }]);
    installFetch();

    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(screen.getByText("Assistant message 44")).toBeInTheDocument());
    expect(screen.queryByText("Assistant message 2")).toBeNull();

    const messageGets = router.calls.filter(
      (call) => call.method === "GET" && call.path.endsWith("/messages"),
    );
    expect(messageGets.map((call) => call.query.get("page"))).toEqual(["1", "2"]);
    expect(messageGets.every((call) => call.query.get("limit") === "30")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Load earlier messages" }));
    await waitFor(() => expect(screen.getByText("User message 1")).toBeInTheDocument());

    const renderedSequences = Array.from(document.querySelectorAll("[data-message-id]")).map(
      (node) => Number(node.getAttribute("data-message-id")?.slice(1)),
    );
    expect(renderedSequences).toEqual(expect.arrayContaining([1, 2, 15, 16, 17, 30, 31, 45]));
    expect(renderedSequences).toEqual([...renderedSequences].sort((a, b) => a - b));
    expect(screen.queryByRole("button", { name: "Load earlier messages" })).toBeNull();
  });

  it("uses the documented 3–1000 character composer validation and Shift+Enter newline", async () => {
    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(screen.getByText("No conversations yet")).toBeInTheDocument());

    const textarea = screen.getByLabelText("Message Open Ops");
    fireEvent.change(textarea, { target: { value: "ab" } });
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();

    fireEvent.change(textarea, { target: { value: "Show overdue Tasks" } });
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(router.calls.filter((call) => call.method === "POST")).toEqual([]);

    fireEvent.change(textarea, { target: { value: "x".repeat(1500) } });
    expect(textarea).toHaveValue("x".repeat(1000));
    expect(screen.getByText("1000/1000")).toBeInTheDocument();
  });
});

describe("OpenOpsWorkspace conversation management", () => {
  it("renames a conversation through PATCH and displays accurate feedback", async () => {
    setupRouter([CONV_1]);
    installFetch();
    render(<OpenOpsWorkspace />);
    await waitFor(() =>
      expect(within(sidebar()).getByText("Q3 Operations Summary")).toBeInTheDocument(),
    );

    const row = sidebarRow("Q3 Operations Summary");
    expect(row).not.toBeNull();
    const menu = openMenu(
      row as HTMLElement,
      /More actions for conversation: Q3 Operations Summary/,
    );
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Rename" }));

    const input = screen.getByLabelText("Conversation title");
    fireEvent.change(input, { target: { value: "December overdue review" } });
    fireEvent.click(screen.getByRole("button", { name: "Save title" }));

    await waitFor(() =>
      expect(within(sidebar()).getByText("December overdue review")).toBeInTheDocument(),
    );
    const patch = router.calls.find((call) => call.method === "PATCH");
    expect(patch?.body).toEqual({ title: "December overdue review" });
    expect(screen.getByRole("status")).toHaveTextContent("Conversation renamed.");
  });

  it("requires explicit delete confirmation and cancel leaves conversation intact", async () => {
    setupRouter([CONV_1, CONV_2]);
    installFetch();
    render(<OpenOpsWorkspace />);
    await waitFor(() =>
      expect(within(sidebar()).getByText("Q3 Operations Summary")).toBeInTheDocument(),
    );

    const row = sidebarRow("Q3 Operations Summary");
    let menu = openMenu(row as HTMLElement, /More actions for conversation: Q3 Operations Summary/);
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Delete" }));
    expect(screen.getByRole("dialog", { name: "Delete conversation" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(router.calls.some((call) => call.method === "DELETE")).toBe(false);
    expect(within(sidebar()).getByText("Q3 Operations Summary")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();

    menu = openMenu(row, /More actions for conversation: Q3 Operations Summary/);
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete conversation" }));

    await waitFor(() => expect(within(sidebar()).queryByText("Q3 Operations Summary")).toBeNull());
    const deleteCall = router.calls.find((call) => call.method === "DELETE");
    expect(deleteCall?.query.get("confirm")).toBe("true");
    await waitFor(() =>
      expect(within(sidebar()).getByText("Inventory Risk Analysis")).toBeInTheDocument(),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Conversation deleted.");
  });

  it("returns to a new-chat state when the final conversation is deleted", async () => {
    setupRouter([CONV_1]);
    installFetch();
    render(<OpenOpsWorkspace />);
    await waitFor(() =>
      expect(within(sidebar()).getByText("Q3 Operations Summary")).toBeInTheDocument(),
    );

    const row = sidebarRow("Q3 Operations Summary");
    const menu = openMenu(
      row as HTMLElement,
      /More actions for conversation: Q3 Operations Summary/,
    );
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete conversation" }));

    await waitFor(() => expect(screen.getByText("No conversations yet")).toBeInTheDocument());
    expect(screen.getByText("Hello, Avijit")).toBeInTheDocument();
    expect(auth.replace).toHaveBeenCalledWith("/open-ops");
  });

  it("loads more history pages in backend order", async () => {
    const conversations = Array.from({ length: 25 }, (_, index) => ({
      ...CONV_1,
      id: `${String(index + 1).padStart(8, "0")}-1111-4111-8111-111111111111`,
      title: `Conversation ${index + 1}`,
      updatedAt: new Date(Date.UTC(2026, 11, 18, 10, 0, 0) - index * 60_000).toISOString(),
      lastMessageAt: null,
      messages: [],
    }));
    setupRouter(conversations);
    installFetch();
    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(within(sidebar()).getByText("Conversation 1")).toBeInTheDocument());
    expect(within(sidebar()).queryByText("Conversation 21")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Load more conversations" }));
    await waitFor(() => expect(within(sidebar()).getByText("Conversation 21")).toBeInTheDocument());
    expect(screen.getByText("25 conversations")).toBeInTheDocument();
  });
});

describe("OpenOpsWorkspace failures, throttling and privacy", () => {
  it("retains the draft on failed send, never shows a fabricated answer, and retries safely", async () => {
    setupRouter([CONV_1]);
    installFetch();
    router.errors["POST messages"] = { status: 503, code: "AI_TIMEOUT" };
    render(<OpenOpsWorkspace />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Open Ops" })).toBeInTheDocument(),
    );

    fireEvent.change(screen.getByLabelText("Message Open Ops"), {
      target: { value: "Retry this question" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/took too long/i));
    expect(screen.getByLabelText("Message Open Ops")).toHaveValue("Retry this question");
    expect(document.querySelectorAll("[data-message-role='ASSISTANT']")).toHaveLength(0);
    expect(document.querySelectorAll("[data-message-id]")).toHaveLength(0);

    delete router.errors["POST messages"];
    fireEvent.click(screen.getByRole("button", { name: "Retry sending" }));
    await waitFor(() =>
      expect(screen.getByText("Answer to Retry this question")).toBeInTheDocument(),
    );
    expect(screen.getByLabelText("Message Open Ops")).toHaveValue("");
  });

  it("maps AI disabled, invalid response and provider failures to safe actionable copy", async () => {
    setupRouter([CONV_1]);
    installFetch();
    render(<OpenOpsWorkspace />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Open Ops" })).toBeInTheDocument(),
    );

    for (const [code, status, pattern] of [
      ["AI_DISABLED", 503, /turned off/i],
      ["AI_RESPONSE_INVALID", 502, /could not answer that reliably/i],
      ["AI_PROVIDER_UNAVAILABLE", 503, /temporarily unavailable/i],
    ] as const) {
      router.errors["POST messages"] = { status, code };
      fireEvent.change(screen.getByLabelText("Message Open Ops"), {
        target: { value: `Question for ${code}` },
      });
      fireEvent.click(screen.getByRole("button", { name: "Send message" }));
      await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(pattern));
      expect(screen.getByRole("alert")).not.toHaveTextContent("error");
    }
  });

  it("honours throttling Retry-After metadata and disables repeated sends", async () => {
    setupRouter([CONV_1]);
    installFetch();
    router.errors["POST messages"] = {
      status: 429,
      code: "RATE_LIMITED",
      details: { retryAfter: 30 },
    };
    render(<OpenOpsWorkspace />);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Open Ops" })).toBeInTheDocument(),
    );

    fireEvent.change(screen.getByLabelText("Message Open Ops"), {
      target: { value: "Ask too fast" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/30 seconds/));
    expect(screen.getByText(/You can try again in \d+s\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Retry sending" })).toBeDisabled();
  });

  it("shows a privacy-safe unavailable state for an inaccessible conversation URL", async () => {
    auth.searchParams = new URLSearchParams("conversation=foreign-uuid");
    setupRouter([
      {
        ...CONV_1,
        messages: [
          userMessage("m1", CONV_1.id, 1, "Owner question"),
          assistantMessage(
            "m2",
            CONV_1.id,
            2,
            "Owner private answer",
            answer("Owner private answer"),
          ),
        ],
      },
    ]);
    installFetch();

    render(<OpenOpsWorkspace />);

    await waitFor(() => expect(screen.getByText(/not available/i)).toBeInTheDocument());
    expect(screen.getByText("Hello, Avijit")).toBeInTheDocument();
    expect(screen.queryByText("Owner private answer")).toBeNull();
    expect(document.querySelector("[data-active-conversation-title]")).toBeNull();
    expect(auth.replace).toHaveBeenCalledWith("/open-ops");
  });

  it("does not show previous user's data after an account identity switch", async () => {
    setupRouter([{ ...CONV_1, messages: [userMessage("m1", CONV_1.id, 1, "Private A")] }]);
    installFetch();
    const { rerender } = render(<OpenOpsWorkspace />);
    await waitFor(() =>
      expect(within(sidebar()).getByText("Q3 Operations Summary")).toBeInTheDocument(),
    );

    setupRouter([{ ...CONV_2, messages: [userMessage("m2", CONV_2.id, 1, "Private B")] }]);
    installFetch();
    setViewer("MEMBER", "viewer-2");
    rerender(<OpenOpsWorkspace />);

    await waitFor(() =>
      expect(within(sidebar()).getByText("Inventory Risk Analysis")).toBeInTheDocument(),
    );
    expect(within(sidebar()).queryByText("Q3 Operations Summary")).toBeNull();
    expect(screen.queryByText("Private A")).toBeNull();
  });

  it("blocks suspended and inactive accounts without querying conversations", () => {
    setViewer("MEMBER");
    auth.viewer = {
      userId: "viewer-suspended",
      role: "MEMBER",
      status: "SUSPENDED",
      scope: { type: "MEMBER", teamId: "team-1" },
    };
    render(<OpenOpsWorkspace />);

    expect(screen.getByRole("alert")).toHaveTextContent(/suspended/i);
    expect(screen.queryByRole("button", { name: "New Chat" })).toBeNull();
    expect(router.calls).toEqual([]);
  });

  it("renders role-scoped capability copy and member examples", async () => {
    setViewer("MEMBER");
    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(screen.getByText("No conversations yet")).toBeInTheDocument());

    expect(screen.getAllByText("Task queries for your assigned scope.").length).toBeGreaterThan(0);
    expect(screen.queryByText(/Operations Snapshot\.$/)).toBeNull();
    expect(
      screen.getByRole("button", { name: "What overdue Tasks do I have?" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Give me a 7 day operational summary." }),
    ).toBeNull();
  });

  it("renders long responses without truncating the answer", async () => {
    const longAnswer = `First line. ${"A very long operational explanation ".repeat(40)}`;
    setupRouter([
      {
        ...CONV_1,
        messages: [
          userMessage("m1", CONV_1.id, 1, "Long question"),
          assistantMessage("m2", CONV_1.id, 2, longAnswer, answer(longAnswer)),
        ],
      },
    ]);
    installFetch();
    render(<OpenOpsWorkspace />);

    await waitFor(() =>
      expect(document.querySelector("[data-message-role='ASSISTANT']")).not.toBeNull(),
    );
    const answerNode = document.querySelector(
      "[data-message-role='ASSISTANT'] p.whitespace-pre-wrap",
    );
    expect(answerNode?.textContent).toBe(longAnswer);
    expect(answerNode).toHaveClass("whitespace-pre-wrap", "break-words");
  });
});

describe("OpenOpsWorkspace mobile history and accessibility", () => {
  it("opens mobile history, navigates between conversations and restores focus on Escape", async () => {
    const first: FakeConversation = {
      ...CONV_1,
      messages: [
        userMessage("m1", CONV_1.id, 1, "Question one"),
        assistantMessage("m2", CONV_1.id, 2, "Answer one", answer("Answer one")),
      ],
    };
    const second: FakeConversation = {
      ...CONV_2,
      messages: [
        userMessage("m3", CONV_2.id, 1, "Question two"),
        assistantMessage("m4", CONV_2.id, 2, "Answer two", answer("Answer two")),
      ],
    };
    setupRouter([first, second]);
    installFetch();
    render(<OpenOpsWorkspace />);
    await waitFor(() => expect(screen.getByText("Answer one")).toBeInTheDocument());

    const trigger = screen.getByRole("button", { name: "Open conversation history" });
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Conversation history" });
    expect(
      within(dialog).getByRole("button", { name: "Close conversation history" }),
    ).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    const openDialog = screen.getByRole("dialog", { name: "Conversation history" });
    const mobileConversationButton = within(openDialog)
      .getByText("Inventory Risk Analysis")
      .closest("button");
    fireEvent.click(mobileConversationButton as HTMLElement);
    await waitFor(() => expect(screen.getByText("Answer two")).toBeInTheDocument());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("supports keyboard menu navigation for conversation actions", async () => {
    setupRouter([CONV_1]);
    installFetch();
    render(<OpenOpsWorkspace />);
    await waitFor(() =>
      expect(within(sidebar()).getByText("Q3 Operations Summary")).toBeInTheDocument(),
    );

    const row = sidebarRow("Q3 Operations Summary");
    const trigger = within(row as HTMLElement).getByRole("button", {
      name: /More actions for conversation: Q3 Operations Summary/,
    });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Rename" })).toHaveFocus();

    fireEvent.keyDown(within(menu).getByRole("menuitem", { name: "Rename" }), { key: "ArrowDown" });
    expect(within(menu).getByRole("menuitem", { name: "Delete" })).toHaveFocus();

    fireEvent.keyDown(within(menu).getByRole("menuitem", { name: "Delete" }), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveFocus();
  });
});
