import { afterEach, describe, expect, it, vi } from "vitest";
import { connectApi } from "@/features/connect/api/connect.api";

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const bodyOf = (call: unknown[] | undefined): unknown => {
  const init = call?.[1] as RequestInit | undefined;
  return init?.body ? JSON.parse(String(init.body)) : undefined;
};

describe("connectApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the approved conversation, message and read routes", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse({ data: [], meta: {} })));

    await connectApi.listConversations({ page: 1, limit: 50 });
    await connectApi.listMessages("11111111-1111-4111-8111-111111111111", {
      before: "40",
      limit: 50,
    });
    await connectApi.sendMessage("11111111-1111-4111-8111-111111111111", {
      body: "Hello",
      clientMessageId: "client-1",
    });
    await connectApi.markRead("11111111-1111-4111-8111-111111111111", "42");

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5000/api/v1/connect/conversations?page=1&limit=50",
    );
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe(
      "http://localhost:5000/api/v1/connect/conversations/11111111-1111-4111-8111-111111111111/messages?before=40&limit=50",
    );
    expect(bodyOf(fetchMock.mock.calls[2])).toEqual({
      body: "Hello",
      clientMessageId: "client-1",
    });
    expect(bodyOf(fetchMock.mock.calls[3])).toEqual({ sequence: "42" });
  });

  it("passes search filters exactly and never invents a channel parameter", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse({ data: [], meta: {} })));

    await connectApi.searchMessages({
      q: "inventory",
      conversationId: "11111111-1111-4111-8111-111111111111",
      senderId: "22222222-2222-4222-8222-222222222222",
      from: "2026-12-01T00:00:00.000Z",
      to: "2026-12-02T23:59:59.999Z",
      sort: "newest",
      page: 2,
      limit: 20,
    });

    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/api/v1/connect/search");
    expect(url.searchParams.get("q")).toBe("inventory");
    expect(url.searchParams.get("conversationId")).toBe("11111111-1111-4111-8111-111111111111");
    expect(url.searchParams.get("senderId")).toBe("22222222-2222-4222-8222-222222222222");
    expect(url.searchParams.get("sort")).toBe("newest");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.has("channelId")).toBe(false);
  });

  it("addresses channels by the conversation UUID and sends no actor id", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        Promise.resolve(jsonResponse({ id: "11111111-1111-4111-8111-111111111111" })),
      );

    await connectApi.createChannel({
      name: "operations",
      visibility: "TEAM",
      teamId: "33333333-3333-4333-8333-333333333333",
    });
    await connectApi.addChannelParticipant(
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
    );
    await connectApi.transferChannelOwnership(
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
    );

    expect(bodyOf(fetchMock.mock.calls[0])).toEqual({
      name: "operations",
      visibility: "TEAM",
      teamId: "33333333-3333-4333-8333-333333333333",
    });
    expect(bodyOf(fetchMock.mock.calls[1])).toEqual({
      userId: "22222222-2222-4222-8222-222222222222",
    });
    expect(bodyOf(fetchMock.mock.calls[2])).toEqual({
      userId: "22222222-2222-4222-8222-222222222222",
    });
  });

  it("sends CUSTOM summary bounds only when supplied", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        Promise.resolve(jsonResponse({ conversationId: "conversation-1" })),
      );

    await connectApi.summarizeConversation("11111111-1111-4111-8111-111111111111", {
      range: "CUSTOM",
      from: "2026-12-01T00:00:00.000Z",
      to: "2026-12-02T23:59:59.999Z",
    });

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost:5000/api/v1/connect/conversations/11111111-1111-4111-8111-111111111111/summary",
    );
    expect(bodyOf(fetchMock.mock.calls[0])).toEqual({
      range: "CUSTOM",
      from: "2026-12-01T00:00:00.000Z",
      to: "2026-12-02T23:59:59.999Z",
    });
  });
});
