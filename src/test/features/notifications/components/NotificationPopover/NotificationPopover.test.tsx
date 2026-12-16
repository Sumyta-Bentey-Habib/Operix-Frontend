import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NotificationPopover } from "@/features/notifications/components/NotificationPopover";
import { NOTIFICATION_STRINGS } from "@/features/notifications/constants/notification-strings";
import type { OperixNotification } from "@/features/notifications/types/notification.types";

const buildNotification = (overrides: Partial<OperixNotification> = {}): OperixNotification => ({
  id: "notif-panel-1",
  type: "TASK_ASSIGNED",
  title: "Task assigned",
  body: "You were assigned to prepare the monthly stock reconciliation.",
  isRead: false,
  readAt: null,
  resolvedAt: null,
  resolution: null,
  actionState: "ACTIONABLE",
  targetType: "TASK",
  targetId: "task-public-1",
  actorId: "actor-1",
  actor: { id: "actor-1", name: "Admin User" },
  createdAt: "2026-12-14T11:56:00.000Z",
  ...overrides,
});

const baseProps = {
  notifications: [buildNotification()],
  unreadCount: 1,
  loading: false,
  error: null,
  markingNotificationId: null,
  onMarkRead: vi.fn(),
};

describe("NotificationPopover", () => {
  it("shows the authoritative unread count and exposes mark all read", () => {
    const onMarkAllRead = vi.fn();
    render(<NotificationPopover {...baseProps} unreadCount={7} onMarkAllRead={onMarkAllRead} />);

    expect(
      screen.getByRole("dialog", { name: NOTIFICATION_STRINGS.popover.ariaLabel }),
    ).toBeInTheDocument();
    expect(screen.getByText("7 unread")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: NOTIFICATION_STRINGS.aria.markAllNotificationsRead }),
    );
    expect(onMarkAllRead).toHaveBeenCalledTimes(1);
  });

  it("keeps the mark-all action but disables it when nothing is unread", () => {
    const onMarkAllRead = vi.fn();
    render(<NotificationPopover {...baseProps} unreadCount={0} onMarkAllRead={onMarkAllRead} />);

    const markAll = screen.getByRole("button", {
      name: NOTIFICATION_STRINGS.aria.markAllNotificationsRead,
    });
    expect(markAll).toBeDisabled();
    expect(screen.queryByText(/unread/)).not.toBeInTheDocument();

    fireEvent.click(markAll);
    expect(onMarkAllRead).not.toHaveBeenCalled();
  });

  it("renders title, message and a relative timestamp for each row", () => {
    render(<NotificationPopover {...baseProps} />);

    expect(screen.getByRole("link", { name: "Task assigned" })).toHaveAttribute(
      "href",
      "/tasks/task-public-1",
    );
    expect(
      screen.getByText("You were assigned to prepare the monthly stock reconciliation."),
    ).toBeInTheDocument();

    const time = screen.getByText(/(now|\d+[mhd])|Dec|2026/);
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("dateTime", "2026-12-14T11:56:00.000Z");
  });

  it("marks a single notification read through its own action", () => {
    const onMarkRead = vi.fn();
    const notification = buildNotification();
    render(
      <NotificationPopover {...baseProps} notifications={[notification]} onMarkRead={onMarkRead} />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: NOTIFICATION_STRINGS.aria.markNotificationRead }),
    );
    expect(onMarkRead).toHaveBeenCalledWith(notification);
  });

  it("resolves a Direct Message notification to its conversation", () => {
    render(
      <NotificationPopover
        {...baseProps}
        notifications={[
          buildNotification({
            type: "DIRECT_MESSAGE_RECEIVED",
            title: "New direct message",
            body: "Ayesha sent you a direct message.",
            targetType: "CHAT_CONVERSATION",
            targetId: "conversation-public-uuid",
          }),
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: "New direct message" })).toHaveAttribute(
      "href",
      "/connect?conversation=conversation-public-uuid",
    );
  });

  it("never offers navigation to a resolved notification", () => {
    render(
      <NotificationPopover
        {...baseProps}
        notifications={[
          buildNotification({
            actionState: "RESOLVED",
            resolvedAt: "2026-12-13T09:00:00.000Z",
          }),
        ]}
      />,
    );

    expect(screen.queryByRole("link", { name: "Task assigned" })).not.toBeInTheDocument();
    expect(screen.getByText(NOTIFICATION_STRINGS.actions.completed)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Task assigned" })).toBeInTheDocument();
  });

  it("labels an unusable target instead of linking to it", () => {
    render(
      <NotificationPopover
        {...baseProps}
        notifications={[
          buildNotification({ targetType: "TASK", targetId: null, actionState: "UNAVAILABLE" }),
        ]}
      />,
    );

    expect(screen.queryByRole("link", { name: "Task assigned" })).not.toBeInTheDocument();
    expect(screen.getByText(NOTIFICATION_STRINGS.actions.targetUnavailable)).toBeInTheDocument();
  });

  it("adds no target affordance to a notification without a target", () => {
    render(
      <NotificationPopover
        {...baseProps}
        notifications={[
          buildNotification({
            type: "PASSWORD_RESET",
            targetType: null,
            targetId: null,
            actionState: "UNAVAILABLE",
          }),
        ]}
      />,
    );

    expect(screen.queryByRole("link", { name: "Task assigned" })).not.toBeInTheDocument();
    expect(
      screen.queryByText(NOTIFICATION_STRINGS.actions.targetUnavailable),
    ).not.toBeInTheDocument();
  });

  it("does not offer a dismiss action the backend cannot persist", () => {
    render(<NotificationPopover {...baseProps} />);

    expect(screen.queryByRole("button", { name: /delete notification/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/^delete$/i)).not.toBeInTheDocument();
  });

  it("does not expose a restricted team route to a Member", () => {
    const teamNotification = buildNotification({
      type: "MEMBER_ASSIGNED_TO_TEAM",
      title: "Team assignment updated",
      targetType: "TEAM",
      targetId: "team-public-1",
    });

    const { rerender } = render(
      <NotificationPopover {...baseProps} notifications={[teamNotification]} viewerRole="MEMBER" />,
    );
    expect(screen.queryByRole("link", { name: "Team assignment updated" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Team assignment updated" })).toBeInTheDocument();

    rerender(
      <NotificationPopover {...baseProps} notifications={[teamNotification]} viewerRole="ADMIN" />,
    );
    expect(screen.getByRole("link", { name: "Team assignment updated" })).toHaveAttribute(
      "href",
      "/teams/team-public-1",
    );
  });

  it("disables the target and the read action while a mutation is in flight", () => {
    const notification = buildNotification();
    render(
      <NotificationPopover
        {...baseProps}
        notifications={[notification]}
        markingNotificationId={notification.id}
      />,
    );

    const link = screen.getByRole("link", { name: "Task assigned" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("tabindex", "-1");
    expect(screen.getByText(NOTIFICATION_STRINGS.actions.markingAsRead)).toBeInTheDocument();
  });

  it("renders an honest empty state", () => {
    render(<NotificationPopover {...baseProps} notifications={[]} unreadCount={0} />);

    expect(screen.getByText(NOTIFICATION_STRINGS.popover.emptyTitle)).toBeInTheDocument();
    expect(screen.getByText(NOTIFICATION_STRINGS.popover.emptyMessage)).toBeInTheDocument();
  });

  it("renders the server error and offers a retry", () => {
    const onRetry = vi.fn();
    render(<NotificationPopover {...baseProps} error={new Error("Boom")} onRetry={onRetry} />);

    expect(screen.getByText("Boom")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: NOTIFICATION_STRINGS.popover.retry }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("announces loading instead of showing an empty state", () => {
    render(<NotificationPopover {...baseProps} loading notifications={[]} />);

    expect(screen.getByRole("status")).toHaveTextContent(NOTIFICATION_STRINGS.popover.loading);
    expect(screen.queryByText(NOTIFICATION_STRINGS.popover.emptyTitle)).not.toBeInTheDocument();
  });

  it("links to the full notifications page", () => {
    render(<NotificationPopover {...baseProps} />);

    expect(
      screen.getByRole("link", { name: NOTIFICATION_STRINGS.popover.viewAll }),
    ).toHaveAttribute("href", "/notifications");
  });
});
