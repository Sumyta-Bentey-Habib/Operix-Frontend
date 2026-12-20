import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NotificationItem } from "@/features/notifications/components/NotificationItem/NotificationItem";
import { NOTIFICATION_STRINGS } from "@/features/notifications/constants/notification-strings";
import type { OperixNotification } from "@/features/notifications/types/notification.types";
import { formatDisplayDate } from "@/utils/date";

const buildNotification = (overrides: Partial<OperixNotification> = {}): OperixNotification => ({
  id: "notif-item-1",
  type: "TASK_ASSIGNED",
  title: "Task Assigned",
  body: "You have been assigned to Task #1",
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

const mockNotification = buildNotification();

describe("NotificationItem", () => {
  it("renders title, description, relative timestamp and the read action", () => {
    const onMarkRead = vi.fn();
    const { container } = render(
      <NotificationItem notification={mockNotification} onMarkRead={onMarkRead} />,
    );

    expect(screen.getByRole("heading", { name: "Task Assigned" })).toBeInTheDocument();
    expect(screen.getByText("You have been assigned to Task #1")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Task Assigned" })).toHaveAttribute(
      "href",
      "/tasks/task-1",
    );

    const time = container.querySelector("time");
    expect(time).not.toBeNull();
    expect(time).toHaveAttribute("dateTime", mockNotification.createdAt);
    expect(time).toHaveAttribute("title", formatDisplayDate(mockNotification.createdAt));

    const markReadBtn = screen.getByRole("button", {
      name: NOTIFICATION_STRINGS.aria.markNotificationRead,
    });
    fireEvent.click(markReadBtn);
    expect(onMarkRead).toHaveBeenCalledWith(mockNotification);
  });

  it("shows the unread marker only while unread and offers no dismiss control", () => {
    const { rerender, container } = render(<NotificationItem notification={mockNotification} />);

    expect(container.querySelector("article")).toHaveAttribute("data-unread", "true");
    expect(screen.queryByRole("button", { name: /delete notification/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/^delete$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^clear all$/i)).not.toBeInTheDocument();

    rerender(
      <NotificationItem
        notification={buildNotification({ isRead: true, readAt: "2026-12-14T11:00:00.000Z" })}
      />,
    );
    expect(container.querySelector("article")).not.toHaveAttribute("data-unread");
    expect(
      screen.queryByRole("button", { name: NOTIFICATION_STRINGS.aria.markNotificationRead }),
    ).not.toBeInTheDocument();
  });

  it("marks the target and read action busy while a mutation is in flight", () => {
    render(
      <NotificationItem
        notification={mockNotification}
        markingNotificationId={mockNotification.id}
      />,
    );

    const link = screen.getByRole("link", { name: "Task Assigned" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("tabindex", "-1");
  });

  it("replaces navigation with a completed chip once the job is resolved", () => {
    render(
      <NotificationItem
        notification={buildNotification({
          targetType: "REGISTRATION_REQUEST",
          targetId: "request-public-id",
          actionState: "RESOLVED",
          resolvedAt: "2026-12-13T09:00:00.000Z",
          resolution: "APPROVED",
        })}
        viewerRole="SUPER_ADMIN"
      />,
    );

    expect(screen.queryByRole("link", { name: "Task Assigned" })).not.toBeInTheDocument();
    expect(screen.getByText(NOTIFICATION_STRINGS.actions.completed)).toBeInTheDocument();
  });

  it("keeps a resolved notification readable and unread until it is marked read", () => {
    render(
      <NotificationItem
        notification={buildNotification({
          actionState: "RESOLVED",
          resolvedAt: "2026-12-13T09:00:00.000Z",
        })}
        onMarkRead={vi.fn()}
      />,
    );

    expect(screen.getByText(NOTIFICATION_STRINGS.actions.completed)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: NOTIFICATION_STRINGS.aria.markNotificationRead }),
    ).toBeInTheDocument();
  });

  it("labels an unusable target as unavailable instead of offering navigation", () => {
    render(
      <NotificationItem
        notification={buildNotification({
          targetType: "REGISTRATION_REQUEST",
          targetId: null,
          actionState: "UNAVAILABLE",
        })}
        viewerRole="SUPER_ADMIN"
      />,
    );

    expect(screen.queryByRole("link", { name: "Task Assigned" })).not.toBeInTheDocument();
    expect(screen.getByText(NOTIFICATION_STRINGS.actions.targetUnavailable)).toBeInTheDocument();
  });

  it("renders no target affordance for notifications without a target", () => {
    render(
      <NotificationItem
        notification={buildNotification({
          type: "PASSWORD_RESET",
          targetType: null,
          targetId: null,
          actionState: "UNAVAILABLE",
        })}
      />,
    );

    expect(screen.queryByRole("link", { name: "Task Assigned" })).not.toBeInTheDocument();
    expect(
      screen.queryByText(NOTIFICATION_STRINGS.actions.targetUnavailable),
    ).not.toBeInTheDocument();
  });

  it("does not expose a restricted team route to a Member", () => {
    const teamNotification = buildNotification({
      type: "MEMBER_ASSIGNED_TO_TEAM",
      targetType: "TEAM",
      targetId: "team-1",
    });

    const { rerender } = render(
      <NotificationItem notification={teamNotification} viewerRole="MEMBER" />,
    );
    expect(screen.queryByRole("link", { name: "Task Assigned" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Task Assigned" })).toBeInTheDocument();

    rerender(<NotificationItem notification={teamNotification} viewerRole="ADMIN" />);
    expect(screen.getByRole("link", { name: "Task Assigned" })).toHaveAttribute(
      "href",
      "/teams/team-1",
    );
  });

  it("renders a recurrence-blocked notification without a broken link", () => {
    render(
      <NotificationItem
        notification={buildNotification({
          type: "TASK_RECURRENCE_BLOCKED",
          targetType: "TASK_RECURRENCE",
          targetId: "recurrence-public-1",
          actionState: "ACTIONABLE",
        })}
        viewerRole="SUPER_ADMIN"
      />,
    );

    expect(screen.queryByRole("link", { name: "Task Assigned" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Task Assigned" })).toBeInTheDocument();
    expect(screen.getByText("You have been assigned to Task #1")).toBeInTheDocument();
  });
});
