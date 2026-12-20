import type { AssistantConversation, AssistantMessage } from "../types/open-ops.types";

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
});

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
});

const validDate = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatOpenOpsDateTime = (value: string | null | undefined): string => {
  const date = validDate(value);
  return date ? DATE_TIME_FORMATTER.format(date) : "";
};

export const formatOpenOpsDate = (value: string | null | undefined): string => {
  const date = validDate(value);
  return date ? DATE_FORMATTER.format(date) : "";
};

export const formatOpenOpsShortDate = (value: string | null | undefined): string => {
  const date = validDate(value);
  return date ? SHORT_DATE_FORMATTER.format(date) : "";
};

export const formatOpenOpsTime = (value: string | null | undefined): string => {
  const date = validDate(value);
  return date ? TIME_FORMATTER.format(date) : "";
};

export const formatConversationTimestamp = (conversation: AssistantConversation): string =>
  formatOpenOpsDateTime(conversation.lastMessageAt ?? conversation.updatedAt);

export const formatShortConversationTimestamp = (conversation: AssistantConversation): string => {
  const date = validDate(conversation.lastMessageAt ?? conversation.updatedAt);
  if (!date) return "";
  return `${SHORT_DATE_FORMATTER.format(date)}, ${TIME_FORMATTER.format(date)}`;
};

/** Backend list ordering is updatedAt DESC, internal id DESC; public id is a stable tiebreaker. */
export const sortConversations = (
  conversations: AssistantConversation[],
): AssistantConversation[] =>
  [...conversations].sort((left, right) => {
    const leftAt = validDate(left.updatedAt)?.getTime() ?? 0;
    const rightAt = validDate(right.updatedAt)?.getTime() ?? 0;
    if (rightAt !== leftAt) return rightAt - leftAt;
    return right.id.localeCompare(left.id);
  });

export const sortMessages = (messages: AssistantMessage[]): AssistantMessage[] =>
  [...messages].sort((left, right) => left.sequence - right.sequence);

export const mergeMessages = (
  current: AssistantMessage[],
  incoming: AssistantMessage[],
): AssistantMessage[] => {
  const byId = new Map<string, AssistantMessage>();
  for (const message of current) byId.set(message.id, message);
  for (const message of incoming) byId.set(message.id, message);
  return sortMessages([...byId.values()]);
};

export const upsertConversation = (
  conversations: AssistantConversation[],
  conversation: AssistantConversation,
): AssistantConversation[] => {
  const exists = conversations.some((item) => item.id === conversation.id);
  const next = exists
    ? conversations.map((item) => (item.id === conversation.id ? conversation : item))
    : [conversation, ...conversations];
  return sortConversations(next);
};

export const normalizeDraft = (value: string): string =>
  value.replace(/\r\n/g, "\n").slice(0, 1000);

export const getDisplayName = (name: string | null | undefined): string | null => {
  const trimmed = (name ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
};

export const getGreetingName = (name: string | null | undefined): string | null => {
  const display = getDisplayName(name);
  if (!display) return null;
  return display.split(/\s+/)[0] ?? display;
};
