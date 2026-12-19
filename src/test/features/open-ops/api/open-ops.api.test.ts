import { afterEach, describe, expect, it, vi } from "vitest";
import { openOpsApi } from "@/features/open-ops";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const requestOf = (call: unknown[] | undefined): RequestInit | undefined =>
  call?.[1] as RequestInit | undefined;

const bodyOf = (call: unknown[] | undefined): unknown => {
  const body = requestOf(call)?.body;
  return body ? JSON.parse(String(body)) : undefined;
};

const ID_1 = "11111111-1111-4111-8111-111111111111";
const ID_2 = "22222222-2222-4222-8222-222222222222";

describe("openOpsApi", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uses only the documented AI-OPS-B1 routes and DTO fields", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse({ data: [], meta: {} })));

    await openOpsApi.createConversation();
    await openOpsApi.createConversation({ title: "Overdue review" });
    await openOpsApi.listConversations({ page: 1, limit: 20 });
    await openOpsApi.getConversation(ID_1);
    await openOpsApi.renameConversation(ID_1, { title: "December review" });
    await openOpsApi.deleteConversation(ID_1);
    await openOpsApi.listMessages(ID_1, { page: 2, limit: 30 });
    await openOpsApi.sendMessage(ID_1, { content: "Show overdue Tasks" });

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5000/api/v1/assistant/conversations",
    );
    expect(requestOf(fetchMock.mock.calls[0])?.method).toBe("POST");
    expect(bodyOf(fetchMock.mock.calls[0])).toEqual({});
    expect(bodyOf(fetchMock.mock.calls[1])).toEqual({ title: "Overdue review" });

    expect(String(fetchMock.mock.calls[2]?.[0])).toBe(
      "http://localhost:5000/api/v1/assistant/conversations?page=1&limit=20",
    );
    expect(requestOf(fetchMock.mock.calls[2])?.method).toBe("GET");

    expect(String(fetchMock.mock.calls[3]?.[0])).toBe(
      `http://localhost:5000/api/v1/assistant/conversations/${ID_1}`,
    );
    expect(requestOf(fetchMock.mock.calls[3])?.method).toBe("GET");

    expect(requestOf(fetchMock.mock.calls[4])?.method).toBe("PATCH");
    expect(bodyOf(fetchMock.mock.calls[4])).toEqual({ title: "December review" });

    expect(String(fetchMock.mock.calls[5]?.[0])).toBe(
      `http://localhost:5000/api/v1/assistant/conversations/${ID_1}?confirm=true`,
    );
    expect(requestOf(fetchMock.mock.calls[5])?.method).toBe("DELETE");

    expect(String(fetchMock.mock.calls[6]?.[0])).toBe(
      `http://localhost:5000/api/v1/assistant/conversations/${ID_1}/messages?page=2&limit=30`,
    );

    expect(String(fetchMock.mock.calls[7]?.[0])).toBe(
      `http://localhost:5000/api/v1/assistant/conversations/${ID_1}/messages`,
    );
    expect(requestOf(fetchMock.mock.calls[7])?.method).toBe("POST");
    expect(bodyOf(fetchMock.mock.calls[7])).toEqual({ content: "Show overdue Tasks" });
  });

  it("never sends ownership, role or system fields in message or conversation bodies", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse({ id: ID_1 })));

    await openOpsApi.createConversation({ title: "Allowed title" });
    await openOpsApi.renameConversation(ID_2, { title: "Renamed" });
    await openOpsApi.sendMessage(ID_1, { content: "Hello Open Ops" });

    for (const [index] of [0, 1, 2].map((i) => [i])) {
      const body = bodyOf(fetchMock.mock.calls[index]) as Record<string, unknown>;
      expect(Object.keys(body).sort()).toEqual(index === 2 ? ["content"] : ["title"]);
      expect(body).not.toHaveProperty("userId");
      expect(body).not.toHaveProperty("ownerId");
      expect(body).not.toHaveProperty("role");
      expect(body).not.toHaveProperty("system");
    }
  });

  it("encodes the public conversation UUID path and forwards abort signals", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse({ data: [], meta: {} })));
    const controller = new AbortController();

    await openOpsApi.listMessages(
      "id/with spaces",
      { page: 1, limit: 20 },
      { signal: controller.signal },
    );

    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      "/assistant/conversations/id%2Fwith%20spaces/messages?page=1&limit=20",
    );
    expect(requestOf(fetchMock.mock.calls[0])?.signal).toBe(controller.signal);
  });
});
