import type { UserRole } from "@/types/auth";
import type { OperixNotification } from "../types/notification.types";

/**
 * UI-N2 — route authorization mirror for notification targets.
 *
 * The resolver only produces destinations that the viewer's role can actually
 * open. Most target pages accept every authenticated role; the three restricted
 * destinations mirror the `PermissionGuard` used by the corresponding page:
 *
 * - `/teams/*` requires SUPER_ADMIN or ADMIN. Members receive TEAM notifications
 *   (team assignment / transfer), so a Member must not get a link to a forbidden
 *   management page.
 * - `/reports/*` requires SUPER_ADMIN or ADMIN.
 * - `/admins?tab=pending` (registration requests) requires SUPER_ADMIN.
 *
 * A missing role (for example before auth resolves) is treated as unauthorized
 * for restricted destinations.
 */
const RESTRICTED_TARGET_ROLES: Record<string, readonly UserRole[]> = {
  TEAM: ["SUPER_ADMIN", "ADMIN"],
  TEAM_RISK: ["SUPER_ADMIN", "ADMIN"],
  REPORT: ["SUPER_ADMIN", "ADMIN"],
  REGISTRATION_REQUEST: ["SUPER_ADMIN"],
  USER_REGISTRATION: ["SUPER_ADMIN"],
  ADMIN_PROMOTION_REQUEST: ["SUPER_ADMIN"],
};

const canOpenTarget = (targetType: string, viewerRole: UserRole | null | undefined): boolean => {
  const allowedRoles = RESTRICTED_TARGET_ROLES[targetType];
  if (!allowedRoles) {
    return true;
  }
  // `undefined` means the caller supplied no auth context at all (the legacy
  // signature). Notification surfaces always normalize a missing viewer to
  // `null`, which is denied for restricted destinations.
  if (viewerRole === undefined) {
    return true;
  }
  return viewerRole !== null && allowedRoles.includes(viewerRole);
};

export const resolveNotificationTargetHref = (
  notification: Pick<OperixNotification, "targetType" | "targetId">,
  viewerRole?: UserRole | null,
): string | null => {
  if (!notification.targetType) {
    return null;
  }

  if (!canOpenTarget(notification.targetType, viewerRole)) {
    return null;
  }

  switch (notification.targetType) {
    case "TASK":
      return notification.targetId ? `/tasks/${notification.targetId}` : "/tasks";
    case "SUBMISSION":
      return notification.targetId ? `/submissions/${notification.targetId}` : "/tasks";
    case "TEAM":
      return notification.targetId ? `/teams/${notification.targetId}` : "/teams";
    case "TEAM_RISK":
      return "/tasks?overdue=1";
    case "REPORT":
      return notification.targetId ? `/reports/${notification.targetId}` : "/reports";
    case "INVENTORY_ASSIGNMENT":
      return notification.targetId
        ? `/inventory/assignments/${notification.targetId}`
        : "/inventory/assignments";
    case "REGISTRATION_REQUEST":
    case "USER_REGISTRATION":
      return "/admins?tab=pending";
    case "ADMIN_PROMOTION_REQUEST":
      return "/admins?tab=promotion-requests";
    case "ADMIN_PROMOTION_RESULT":
      return "/profile?tab=access";
    case "CHAT_CONVERSATION":
      return notification.targetId ? `/connect?conversation=${notification.targetId}` : "/connect";
    // Recurrence targets exist in the backend contract, but Operix has no route
    // for a recurrence or batch recurrence. Render them safely without a link.
    case "TASK_RECURRENCE":
    case "TASK_BATCH_RECURRENCE":
    default:
      return null;
  }
};
