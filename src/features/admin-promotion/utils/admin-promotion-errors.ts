import { isOperixApiError } from "@/lib/api";

const ERROR_MESSAGES: Record<string, string> = {
  ADMIN_PROMOTION_REQUEST_ALREADY_PENDING:
    "You already have a pending Admin access request. Wait for a Super Admin to review it.",
  ADMIN_PROMOTION_REQUEST_NOT_PENDING:
    "This promotion request was already reviewed or changed. Refresh the list.",
  ADMIN_PROMOTION_REQUEST_NOT_FOUND: "This promotion request is no longer available.",
  ADMIN_PROMOTION_REQUESTER_NOT_ELIGIBLE:
    "The requester is no longer an active Member eligible for promotion.",
  ADMIN_PROMOTION_BLOCKED_BY_UNRESOLVED_WORK:
    "This Member still has unresolved work that would be invalidated by promotion. Resolve or reassign the listed items before approving.",
  ADMIN_PROMOTION_SELF_REVIEW_FORBIDDEN: "You cannot review your own promotion request.",
  FORBIDDEN: "You do not have permission to perform this action.",
};

export const getAdminPromotionErrorMessage = (error: unknown): string => {
  if (isOperixApiError(error)) {
    if (
      error.code === "ADMIN_PROMOTION_BLOCKED_BY_UNRESOLVED_WORK" &&
      error.message.trim().length > 0
    ) {
      return error.message;
    }
    return ERROR_MESSAGES[error.code] ?? error.message ?? "The request could not be completed.";
  }
  if (error instanceof Error && error.message.trim().length > 0) return error.message;
  return "The request could not be completed.";
};

export const ADMIN_PROMOTION_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending Approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};
