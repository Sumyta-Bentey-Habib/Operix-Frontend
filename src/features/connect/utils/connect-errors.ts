import { isOperixApiError } from "@/lib/api";

/**
 * Connect error copy.
 *
 * The backend returns a stable `code` inside the shared error envelope. The
 * interface decides what to say from that code, never by string-matching a
 * human message, so a wording change cannot silently alter behaviour.
 */

const CONNECT_ERROR_MESSAGES: Record<string, string> = {
  CONNECT_CONVERSATION_NOT_FOUND:
    "This conversation is not available. It may have been removed, or you no longer have access.",
  CONNECT_CHANNEL_NOT_FOUND: "This channel is not available to you.",
  CONNECT_CHANNEL_NOT_JOINABLE: "You are not permitted to join this channel.",
  CONNECT_CHANNEL_CREATION_FORBIDDEN:
    "You are not permitted to create a channel with that visibility.",
  CONNECT_CHANNEL_ADMIN_REQUIRED: "Only a channel admin can do that.",
  CONNECT_CHANNEL_OWNER_ONLY: "Only the channel owner can do that.",
  CONNECT_CHANNEL_OWNER_MUST_TRANSFER:
    "Transfer ownership before leaving the channel or removing its owner.",
  CONNECT_CHANNEL_PARTICIPANT_NOT_FOUND: "That person is no longer a member.",
  CONNECT_CHANNEL_TARGET_NOT_ELIGIBLE: "That person cannot be added to this channel.",
  CONNECT_CHANNEL_SELF_ACTION_NOT_ALLOWED: "That action is not allowed on your own membership.",
  CONNECT_CHANNEL_TEAM_ADMIN_UNAVAILABLE:
    "The Team has no active administrator, so the channel cannot be created.",
  CONNECT_CONVERSATION_READ_ONLY: "This conversation is read-only.",
  CONNECT_MESSAGE_NOT_FOUND: "That message is no longer available.",
  CONNECT_MESSAGE_ID_REUSED: "A different message was already sent with this identifier.",
  CONNECT_REACTION_INVALID: "That reaction is not supported.",
  CONNECT_READ_SEQUENCE_INVALID: "The read position could not be applied.",
  CONNECT_RECIPIENT_NOT_FOUND: "That person is not available.",
  CONNECT_RECIPIENT_NOT_ACTIVE: "That account is not active.",
  CONNECT_RECIPIENT_NOT_ELIGIBLE: "You are not permitted to message that person.",
  CONNECT_SELF_CONVERSATION_NOT_ALLOWED: "You cannot start a direct message with yourself.",
  CONNECT_SEARCH_RANGE_INVALID: "That search range is invalid.",
  CONNECT_SUMMARY_RANGE_INVALID: "That summary range is invalid.",
  CONNECT_SUMMARY_WINDOW_TOO_LARGE: "A custom summary range cannot exceed 31 days.",
  CONNECT_SUMMARY_COOLDOWN: "Please wait before summarizing this conversation again.",
  CONNECT_REALTIME_UNAUTHORIZED: "Your session is no longer authorized for real-time updates.",
  CONNECT_REALTIME_NOT_SUBSCRIBED: "Live updates for this conversation are not available.",
  CONNECT_REALTIME_SUBSCRIPTION_LIMIT: "Too many conversations are open at once.",
  CONNECT_REALTIME_CONNECTION_LIMIT: "Too many active Connect sessions.",

  AI_DISABLED: "AI summaries are disabled on this deployment.",
  AI_RATE_LIMITED: "The AI provider is rate limiting requests. Try again later.",
  AI_PROVIDER_UNAVAILABLE: "The AI provider is unavailable right now.",
  AI_RESPONSE_INVALID: "The AI response could not be used. Try again.",
  RATE_LIMITED: "Too many requests. Wait a moment and try again.",
  AUTH_REQUIRED: "Your session has expired. Sign in again.",
  NETWORK_ERROR: "Unable to reach the Operix API.",
};

export const isConnectErrorCode = (error: unknown, code: string): boolean =>
  isOperixApiError(error) && error.code === code;

export const getConnectErrorCode = (error: unknown): string | null =>
  isOperixApiError(error) ? error.code : null;

export const getConnectErrorMessage = (
  error: unknown,
  fallback = "Something went wrong. Try again.",
): string => {
  if (isOperixApiError(error)) {
    return CONNECT_ERROR_MESSAGES[error.code] ?? error.message ?? fallback;
  }

  return error instanceof Error && error.message ? error.message : fallback;
};

/** True when the failure means the API/session is unusable, not this action. */
export const isConnectAuthenticationError = (error: unknown): boolean =>
  isOperixApiError(error) &&
  (error.status === 401 || error.code === "AUTH_REQUIRED" || error.code === "ACCOUNT_INACTIVE");

/** Retry delay (seconds) carried by a cooldown/rate-limit response. */
export const getRetryAfterSeconds = (error: unknown): number | null => {
  if (!isOperixApiError(error) || !error.details || typeof error.details !== "object") {
    return null;
  }

  const details = error.details as Record<string, unknown>;
  return typeof details.retryAfter === "number" ? details.retryAfter : null;
};
