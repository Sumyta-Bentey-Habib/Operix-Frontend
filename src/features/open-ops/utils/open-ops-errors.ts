import { isOperixApiError } from "@/lib/api";

const ERROR_MESSAGES: Record<string, string> = {
  ASSISTANT_CONVERSATION_NOT_FOUND:
    "This conversation is not available. It may have been removed, or it does not belong to this account.",
  AI_DISABLED: "Open Ops is turned off for this workspace. You can continue using Operix normally.",
  AI_TIMEOUT: "Open Ops took too long to answer. Try a shorter question or try again.",
  AI_PROVIDER_UNAVAILABLE:
    "Open Ops is temporarily unavailable. You can continue using Operix normally.",
  AI_GENERATION_FAILED:
    "Open Ops is temporarily unavailable. You can continue using Operix normally.",
  AI_RESPONSE_INVALID: "Open Ops could not answer that reliably. Try rephrasing the question.",
  AI_RATE_LIMITED: "Open Ops is rate limited. Wait a minute and try again.",
  RATE_LIMITED: "You have reached the Open Ops message limit. Wait a minute and try again.",
  VALIDATION_ERROR: "The request was not valid. Check your input and try again.",
  ACCOUNT_INACTIVE:
    "Your account is inactive. Open Ops is unavailable until your account is active again.",
  ACCOUNT_SUSPENDED:
    "Your account is suspended. Open Ops is unavailable until your account is active again.",
  AUTH_REQUIRED: "Your session has expired. Sign in again.",
  NETWORK_ERROR: "Unable to reach Operix. Check your connection and try again.",
};

export const getOpenOpsErrorCode = (error: unknown): string | null =>
  isOperixApiError(error) ? error.code : null;

export const getOpenOpsErrorMessage = (
  error: unknown,
  fallback = "Open Ops is temporarily unavailable. You can continue using Operix normally.",
): string => {
  if (!isOperixApiError(error)) return fallback;

  const retryAfter = getOpenOpsRetryAfterSeconds(error);
  if (error.code === "RATE_LIMITED" && retryAfter !== null) {
    return `You have reached the Open Ops message limit. Try again in ${formatRetryWait(retryAfter)}.`;
  }
  if (error.code === "AI_RATE_LIMITED" && retryAfter !== null) {
    return `Open Ops is rate limited. Try again in ${formatRetryWait(retryAfter)}.`;
  }

  return ERROR_MESSAGES[error.code] ?? fallback;
};

export const getOpenOpsRetryAfterSeconds = (error: unknown): number | null => {
  if (!isOperixApiError(error) || error.details === null || typeof error.details !== "object") {
    return null;
  }

  const details = error.details as Record<string, unknown>;
  const value = details.retryAfter;
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.ceil(value) : null;
};

export const isOpenOpsConversationNotFound = (error: unknown): boolean =>
  getOpenOpsErrorCode(error) === "ASSISTANT_CONVERSATION_NOT_FOUND";

export const isOpenOpsAccountError = (error: unknown): boolean => {
  const code = getOpenOpsErrorCode(error);
  return code === "ACCOUNT_INACTIVE" || code === "ACCOUNT_SUSPENDED" || code === "AUTH_REQUIRED";
};

const formatRetryWait = (seconds: number): string =>
  seconds === 1 ? "1 second" : `${seconds} seconds`;
