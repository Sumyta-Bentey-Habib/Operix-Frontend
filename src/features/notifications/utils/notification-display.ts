import type { OperixNotification } from "../types/notification.types";

export const formatNotificationType = (type: string): string =>
  type
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");

export const getNotificationActorName = (notification: OperixNotification): string =>
  notification.actor?.name ?? "System";

/**
 * UI-N1 — visual family for a notification type.
 *
 * Only the types the backend actually writes are mapped. Anything else (a future
 * type, or a legacy row) resolves to `default`, so the panel never claims a
 * meaning the backend has not sent.
 */
export type NotificationIconKind =
  "task" | "team" | "inventory" | "registration" | "message" | "default";

export const resolveNotificationIconKind = (type: string): NotificationIconKind => {
  switch (type) {
    case "MEMBER_ASSIGNED_TO_TEAM":
    case "MEMBER_TRANSFERRED":
    case "TEAM_ADMIN_REASSIGNED":
    case "TEAM_AT_RISK":
    case "TEAM_TASK_COMPLETED":
    case "GOAL_ACHIEVED":
      return "team";
    case "INVENTORY_ASSIGNED":
      return "inventory";
    case "REGISTRATION_REQUESTED":
      return "registration";
    case "DIRECT_MESSAGE_RECEIVED":
      return "message";
    default:
      break;
  }
  if (type.startsWith("TASK_")) {
    return "task";
  }
  if (type.startsWith("ADMIN_PROMOTION_") || type.startsWith("REGISTRATION_")) {
    return "registration";
  }

  return "default";
};
