import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NotificationBell } from "@/features/notifications/components/NotificationBell/NotificationBell";
import { NOTIFICATION_STRINGS } from "@/features/notifications/constants/notification-strings";
import type { OperixNotification } from "@/features/notifications/types/notification.types";
import { NOTIFICATIONS_CHANGED_EVENT } from "@/features/notifications/utils/deleted-notifications-storage";

const useAuthMock = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const buildNotification = (overrides: Partial<OperixNotification> = {}): OperixNotification => ({
  id: "notif-bell-1",
  type: "TASK_ASSIGNED",
  title: "Task assigned",
  body: "A new task was assigned to you.",
  isRead: false,
  readAt: null,
  resolvedAt: null,
  resolution: null,
  actionState: "ACTIONABLE",
  targetType: "TASK",
  targetId: "task-bell-1",
  actorId: "actor-1",
  actor: { id: "actor-1", name: "Admin User" },
  createdAt: "2026-12-14T11:58:00.000Z",
  ...overrides,
});

interface ServerState {
  unread: number;
  items: OperixNotification[];
  listCalls: number;
  readAllCalls: number;
}

const installServer = (): { state: ServerState; fetchMock: ReturnType<typeof vi.fn> } => {
  const items = [buildNotification()];
  const state: ServerState = { unread: 1, items, listCalls: 0, readAllCalls: 0 };

  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const method = (init?.method ?? "GET").toUpperCase();

    if (url.includes("/notifications/unread-count")) {
      return Promise.resolve(jsonResponse({ count: state.unread }));
    }

    if (url.includes("/notifications/read-all") && method === "PATCH") {
      state.readAllCalls += 1;
      state.unread = 0;
      state.items = state.items.map((item) => ({
        ...item,
        isRead: true,
        readAt: "2026-12-14T12:00:00.000Z",
      }));
      return Promise.resolve(
        jsonResponse({ updatedCount: 1, markedAt: "2026-12-14T12:00:00.000Z" }),
      );
    }

    if (/\/notifications\/[^/]+\/read$/.test(url) && method === "PATCH") {
      state.unread = Math.max(0, state.unread - 1);
      state.items = state.items.map((item) => ({ ...item, isRead: true }));
      return Promise.resolve(jsonResponse(state.items[0]));
    }

    if (url.includes("/notifications?")) {
      state.listCalls += 1;
      return Promise.resolve(
        jsonResponse({
          data: state.items,
          meta: {
            page: 1,
            limit: 5,
            total: state.items.length,
            totalPages: state.items.length > 0 ? 1 : 0,
          },
        }),
      );
    }

    return Promise.resolve(jsonResponse({}));
  });

  vi.spyOn(globalThis, "fetch").mockImplementation(fetchMock as typeof fetch);
  return { state, fetchMock };
};

const openPanel = async () => {
  fireEvent.click(screen.getByRole("button", { name: /view notifications/i }));
  return screen.findByRole("dialog", { name: NOTIFICATION_STRINGS.popover.ariaLabel });
};

describe("NotificationBell", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    useAuthMock.mockReset();
  });

  it("does not read notifications before auth hydration is authenticated", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    useAuthMock.mockReturnValue({ hydrationStatus: "LOADING" });

    render(<NotificationBell />);
    await waitFor(() => expect(fetchMock).not.toHaveBeenCalled());
  });

  it("shows unread count and refreshes the latest preview when opened", async () => {
    const { fetchMock } = installServer();
    useAuthMock.mockReturnValue({ hydrationStatus: "AUTHENTICATED" });

    render(<NotificationBell />);

    expect(await screen.findByText("1")).toBeInTheDocument();
    await openPanel();

    expect(await screen.findByText("1 unread")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Task assigned" })).toHaveAttribute(
      "href",
      "/tasks/task-bell-1",
    );

    expect(
      fetchMock.mock.calls.some((call) =>
        String(call[0]).endsWith("/notifications?page=1&limit=5"),
      ),
    ).toBe(true);
  });

  it("exposes expanded state and closes on Escape with focus restored", async () => {
    installServer();
    useAuthMock.mockReturnValue({ hydrationStatus: "AUTHENTICATED" });

    render(<NotificationBell />);

    const trigger = screen.getByRole("button", { name: /view notifications/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");

    await openPanel();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", "app-notification-panel");

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: NOTIFICATION_STRINGS.popover.ariaLabel }),
      ).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(trigger);
  });

  it("closes when the pointer goes outside the bell", async () => {
    installServer();
    useAuthMock.mockReturnValue({ hydrationStatus: "AUTHENTICATED" });

    render(<NotificationBell />);
    await openPanel();

    fireEvent.mouseDown(document.body);

    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: NOTIFICATION_STRINGS.popover.ariaLabel }),
      ).not.toBeInTheDocument(),
    );
  });

  it("marks all read through the authorized endpoint and reconciles the preview", async () => {
    const { state } = installServer();
    useAuthMock.mockReturnValue({ hydrationStatus: "AUTHENTICATED" });

    render(<NotificationBell />);
    await openPanel();

    await screen.findByText("1 unread");
    fireEvent.click(
      screen.getByRole("button", { name: NOTIFICATION_STRINGS.aria.markAllNotificationsRead }),
    );

    await waitFor(() => expect(state.readAllCalls).toBe(1));
    await waitFor(() => expect(screen.queryByText("1 unread")).not.toBeInTheDocument());
    expect(
      screen.queryByRole("button", { name: NOTIFICATION_STRINGS.aria.markNotificationRead }),
    ).not.toBeInTheDocument();
  });

  it("reconciles the open preview when a live notification arrives", async () => {
    const { state } = installServer();
    useAuthMock.mockReturnValue({ hydrationStatus: "AUTHENTICATED" });

    render(<NotificationBell />);
    await openPanel();

    await waitFor(() => expect(state.listCalls).toBeGreaterThan(0));
    const callsBefore = state.listCalls;

    act(() => {
      window.dispatchEvent(new CustomEvent(NOTIFICATIONS_CHANGED_EVENT));
    });

    await waitFor(() => expect(state.listCalls).toBe(callsBefore + 1));
  });

  it("links to the full notifications page", async () => {
    installServer();
    useAuthMock.mockReturnValue({ hydrationStatus: "AUTHENTICATED" });

    render(<NotificationBell />);
    await openPanel();

    expect(
      screen.getByRole("link", { name: NOTIFICATION_STRINGS.popover.viewAll }),
    ).toHaveAttribute("href", "/notifications");
  });
});
