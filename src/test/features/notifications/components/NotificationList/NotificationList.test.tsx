import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NotificationList } from "@/features/notifications/components/NotificationList/NotificationList";
import { NOTIFICATION_STRINGS } from "@/features/notifications/constants/notification-strings";
import type { OperixNotification } from "@/features/notifications/types/notification.types";
import { NOTIFICATIONS_CHANGED_EVENT } from "@/features/notifications/utils/deleted-notifications-storage";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const useAuthMock = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => useAuthMock(),
}));

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const buildNotification = (overrides: Partial<OperixNotification> = {}): OperixNotification => ({
  id: "notif-list-1",
  type: "TASK_ASSIGNED",
  title: "Task Assigned 1",
  body: "Body 1",
  isRead: false,
  readAt: null,
  resolvedAt: null,
  resolution: null,
  actionState: "ACTIONABLE",
  targetType: "TASK",
  targetId: "task-1",
  actorId: "actor-1",
  actor: { id: "actor-1", name: "Admin User" },
  createdAt: "2026-12-14T10:00:00.000Z",
  ...overrides,
});

interface ServerState {
  items: OperixNotification[];
  listQueries: Array<{ page: number; limit: number; read: string | null; type: string | null }>;
  readCalls: string[];
  readAllCalls: number;
  failList: boolean;
  failMutation: boolean;
}

const installServer = (items: OperixNotification[]): { state: ServerState } => {
  const state: ServerState = {
    items,
    listQueries: [],
    readCalls: [],
    readAllCalls: 0,
    failList: false,
    failMutation: false,
  };

  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = new URL(
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url,
    );
    const method = (init?.method ?? "GET").toUpperCase();

    if (url.pathname.endsWith("/notifications/unread-count")) {
      return jsonResponse({ count: state.items.filter((item) => !item.isRead).length });
    }

    if (url.pathname.endsWith("/notifications/read-all") && method === "PATCH") {
      state.readAllCalls += 1;
      if (state.failMutation) {
        return jsonResponse(
          {
            message: "Unable to mark notifications as read.",
            code: "NETWORK_ERROR",
            details: null,
          },
          500,
        );
      }
      const updatedCount = state.items.filter((item) => !item.isRead).length;
      const markedAt = "2026-12-14T12:00:00.000Z";
      state.items = state.items.map((item) => ({
        ...item,
        isRead: true,
        readAt: markedAt,
      }));
      return jsonResponse({ updatedCount, markedAt });
    }

    const readMatch = url.pathname.match(/\/notifications\/([^/]+)\/read$/);
    if (readMatch && method === "PATCH") {
      const id = decodeURIComponent(readMatch[1]!);
      state.readCalls.push(id);
      if (state.failMutation) {
        return jsonResponse(
          {
            message: "Unable to mark this notification as read.",
            code: "NETWORK_ERROR",
            details: null,
          },
          500,
        );
      }
      state.items = state.items.map((item) =>
        item.id === id ? { ...item, isRead: true, readAt: "2026-12-14T12:00:00.000Z" } : item,
      );
      return jsonResponse(state.items.find((item) => item.id === id) ?? {});
    }

    if (url.pathname.endsWith("/notifications") && method === "GET") {
      const page = Number(url.searchParams.get("page") ?? "1") || 1;
      const limit = Number(url.searchParams.get("limit") ?? "20") || 20;
      const read = url.searchParams.get("read");
      const type = url.searchParams.get("type");
      state.listQueries.push({ page, limit, read, type });

      if (state.failList) {
        return jsonResponse(
          { message: "Unable to load notifications.", code: "NETWORK_ERROR", details: null },
          500,
        );
      }

      let filtered = state.items;
      if (read === "false") filtered = filtered.filter((item) => !item.isRead);
      if (read === "true") filtered = filtered.filter((item) => item.isRead);
      if (type) filtered = filtered.filter((item) => item.type === type);

      const total = filtered.length;
      const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
      const start = (page - 1) * limit;
      return jsonResponse({
        data: filtered.slice(start, start + limit),
        meta: { page, limit, total, totalPages },
      });
    }

    return jsonResponse({});
  });

  return { state };
};

describe("NotificationList", () => {
  const userId = "list-test-user";

  beforeEach(() => {
    window.localStorage.clear();
    useAuthMock.mockReturnValue({
      viewer: { userId, role: "SUPER_ADMIN", status: "ACTIVE", scope: { type: "GLOBAL" } },
      hydrationStatus: "AUTHENTICATED",
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    useAuthMock.mockReset();
  });

  it("renders notifications, unread count and independent business states without dismissal", async () => {
    installServer([
      buildNotification(),
      buildNotification({
        id: "notif-list-2",
        type: "REGISTRATION_REQUESTED",
        title: "Registration reviewed",
        body: "The request was already approved.",
        targetType: "REGISTRATION_REQUEST",
        targetId: "request-1",
        actionState: "RESOLVED",
        resolvedAt: "2026-12-13T09:00:00.000Z",
        resolution: "APPROVED",
      }),
      buildNotification({
        id: "notif-list-3",
        title: "Old unavailable",
        isRead: true,
        readAt: "2026-12-12T09:00:00.000Z",
        targetType: "TASK",
        targetId: null,
        actionState: "UNAVAILABLE",
      }),
    ]);

    render(<NotificationList />);

    expect(await screen.findByText("Task Assigned 1")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: NOTIFICATION_STRINGS.header.title }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 unread")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Task Assigned 1" })).toHaveAttribute(
      "href",
      "/tasks/task-1",
    );

    // Resolved but unread: the status chip and the read action coexist.
    expect(screen.getByText(NOTIFICATION_STRINGS.actions.completed)).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: NOTIFICATION_STRINGS.aria.markNotificationRead }),
    ).toHaveLength(2);
    expect(screen.getByText(NOTIFICATION_STRINGS.actions.targetUnavailable)).toBeInTheDocument();

    // The backend has no delete endpoint, so the page exposes no dismissal UI.
    expect(screen.queryByRole("button", { name: /delete notification/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /clear all/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/^delete$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^clear all$/i)).not.toBeInTheDocument();
  });

  it("marks a single notification read through the authorized endpoint and reconciles the row", async () => {
    const { state } = installServer([
      buildNotification(),
      buildNotification({
        id: "notif-list-2",
        title: "Task Assigned 2",
        targetId: "task-2",
      }),
    ]);

    render(<NotificationList />);
    expect(await screen.findByText("Task Assigned 1")).toBeInTheDocument();
    expect(screen.getByText("2 unread")).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole("button", {
        name: NOTIFICATION_STRINGS.aria.markNotificationRead,
      })[0]!,
    );

    await waitFor(() => expect(state.readCalls).toEqual(["notif-list-1"]));
    await waitFor(() => expect(screen.getByText("1 unread")).toBeInTheDocument());
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", {
          name: NOTIFICATION_STRINGS.aria.markNotificationRead,
        }),
      ).toHaveLength(1),
    );
  });

  it("marks all visible notifications read and disables the action at zero unread", async () => {
    const { state } = installServer([
      buildNotification(),
      buildNotification({
        id: "notif-list-2",
        title: "Registration reviewed",
        targetType: "REGISTRATION_REQUEST",
        targetId: "request-1",
        actionState: "RESOLVED",
        resolvedAt: "2026-12-13T09:00:00.000Z",
      }),
    ]);

    render(<NotificationList />);
    expect(await screen.findByText("Task Assigned 1")).toBeInTheDocument();

    const markAll = screen.getByRole("button", {
      name: NOTIFICATION_STRINGS.aria.markAllNotificationsRead,
    });
    expect(markAll).toBeEnabled();
    fireEvent.click(markAll);

    await waitFor(() => expect(state.readAllCalls).toBe(1));
    await waitFor(() => expect(markAll).toBeDisabled());
    await waitFor(() => expect(screen.queryByText(/unread/)).not.toBeInTheDocument());
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: NOTIFICATION_STRINGS.aria.markNotificationRead }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByText(NOTIFICATION_STRINGS.actions.completed)).toBeInTheDocument();
  });

  it("shows loading, empty and error states honestly", async () => {
    installServer([]);
    const { unmount } = render(<NotificationList />);

    expect(screen.getByRole("status")).toHaveTextContent(NOTIFICATION_STRINGS.states.loading);
    expect(await screen.findByText(NOTIFICATION_STRINGS.states.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(NOTIFICATION_STRINGS.states.emptyMessage)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: NOTIFICATION_STRINGS.aria.markAllNotificationsRead }),
    ).toBeDisabled();
    unmount();

    const { state } = installServer([buildNotification()]);
    state.failList = true;
    render(<NotificationList />);

    expect(await screen.findByText("Unable to reach the server. Try again.")).toBeInTheDocument();
    state.failList = false;
    fireEvent.click(screen.getByRole("button", { name: NOTIFICATION_STRINGS.popover.retry }));
    expect(await screen.findByText("Task Assigned 1")).toBeInTheDocument();
  });

  it("reports a failed read mutation without hiding the row", async () => {
    const { state } = installServer([buildNotification()]);
    state.failMutation = true;

    render(<NotificationList />);
    expect(await screen.findByText("Task Assigned 1")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: NOTIFICATION_STRINGS.aria.markNotificationRead }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to reach the server. Try again.",
    );
    expect(screen.getByText("Task Assigned 1")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: NOTIFICATION_STRINGS.aria.markNotificationRead }),
    ).toBeInTheDocument();
  });

  it("applies server-side filters and resets them back to the full list", async () => {
    const { state } = installServer([
      buildNotification(),
      buildNotification({
        id: "notif-list-2",
        type: "REPORT_SUBMITTED",
        title: "Report submitted",
        body: "A report is ready for review.",
        targetType: "REPORT",
        targetId: "report-1",
        isRead: true,
        readAt: "2026-12-13T09:00:00.000Z",
      }),
    ]);

    render(<NotificationList />);
    expect(await screen.findByText("Task Assigned 1")).toBeInTheDocument();
    expect(screen.getByText("Report submitted")).toBeInTheDocument();

    selectGlideOption(
      screen.getByRole("combobox", { name: NOTIFICATION_STRINGS.filters.readStatusLabel }),
      "Unread",
    );
    fireEvent.change(screen.getByPlaceholderText(NOTIFICATION_STRINGS.filters.typePlaceholder), {
      target: { value: " TASK_ASSIGNED " },
    });
    fireEvent.click(screen.getByRole("button", { name: NOTIFICATION_STRINGS.filters.apply }));

    await waitFor(() =>
      expect(state.listQueries[state.listQueries.length - 1]).toMatchObject({
        page: 1,
        read: "false",
        type: "TASK_ASSIGNED",
      }),
    );
    await waitFor(() => expect(screen.queryByText("Report submitted")).not.toBeInTheDocument());
    expect(screen.getByText("Task Assigned 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: NOTIFICATION_STRINGS.filters.reset }));
    await waitFor(() =>
      expect(state.listQueries[state.listQueries.length - 1]).toMatchObject({
        page: 1,
        read: null,
        type: null,
      }),
    );
    expect(await screen.findByText("Report submitted")).toBeInTheDocument();
  });

  it("requests the next page through the preserved pagination control", async () => {
    const items = Array.from({ length: 21 }, (_, index) =>
      buildNotification({
        id: `notif-page-${index + 1}`,
        title: `Notification ${String(index + 1).padStart(2, "0")}`,
        targetId: `task-${index + 1}`,
      }),
    );
    const { state } = installServer(items);

    render(<NotificationList />);
    expect(await screen.findByText("Notification 01")).toBeInTheDocument();
    expect(screen.queryByText("Notification 21")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() =>
      expect(state.listQueries[state.listQueries.length - 1]).toMatchObject({
        page: 2,
        limit: 20,
      }),
    );
    expect(await screen.findByText("Notification 21")).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  });

  it("reconciles an external notification event as a live update", async () => {
    const { state } = installServer([buildNotification()]);
    render(<NotificationList />);
    expect(await screen.findByText("Task Assigned 1")).toBeInTheDocument();

    state.items = [
      buildNotification({
        id: "notif-live-1",
        title: "Live notification arrived",
        targetId: "task-live",
      }),
      ...state.items,
    ];

    act(() => {
      window.dispatchEvent(new CustomEvent(NOTIFICATIONS_CHANGED_EVENT));
    });

    expect(await screen.findByText("Live notification arrived")).toBeInTheDocument();
  });

  it("hides a restricted team destination from a Member while keeping the notification readable", async () => {
    useAuthMock.mockReturnValue({
      viewer: {
        userId: "member-user",
        role: "MEMBER",
        status: "ACTIVE",
        scope: { type: "MEMBER", teamId: "team-1" },
      },
      hydrationStatus: "AUTHENTICATED",
    });
    installServer([
      buildNotification({
        type: "MEMBER_ASSIGNED_TO_TEAM",
        title: "Team assignment updated",
        body: "You have been assigned to a team.",
        targetType: "TEAM",
        targetId: "team-1",
      }),
    ]);

    render(<NotificationList />);
    expect(await screen.findByText("Team assignment updated")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Team assignment updated" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Team assignment updated" })).toBeInTheDocument();
  });
});
