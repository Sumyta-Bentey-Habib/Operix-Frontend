import type { UserRole, UserStatus } from "@/types/auth";
import type { PaginationMeta } from "@/types/pagination";

/**
 * Public Operix Connect contracts.
 *
 * Every identifier below is the public UUID the backend returns. The frontend
 * never receives, stores or sends an internal database id, and every sequence
 * value stays a decimal string because the backend serializes 64-bit counters
 * that way.
 */

export type ChatConversationType = "DIRECT" | "CHANNEL";

export type ChatChannelVisibility = "ORGANIZATION" | "TEAM" | "PRIVATE";

export type ChatParticipantRole = "ADMIN" | "MEMBER";

export type ChatPresenceVisibility = "EVERYONE" | "NOBODY";

export type ConnectPresenceStatus = "ONLINE" | "AWAY" | "OFFLINE";

/** Presence is genuinely unknown until the server reports it. */
export type ConnectPresenceDisplay = ConnectPresenceStatus | "UNKNOWN";

export type ConnectSummaryRange = "LAST_50" | "UNREAD" | "TODAY" | "CUSTOM";

export type ChatSearchSort = "relevance" | "newest" | "oldest";

export interface ChatUserSummary {
  id: string;
  name: string;
  role: UserRole;
  status: UserStatus;
}

export interface ChatReactionSummary {
  emoji: string;
  count: number;
  reactedByViewer: boolean;
}

export interface ChatParticipant {
  user: ChatUserSummary;
  role: ChatParticipantRole;
  joinedAt: string;
}

export interface ChatTeamSummary {
  id: string;
  name: string;
}

export interface ChatChannelSummary {
  name: string;
  description: string | null;
  visibility: ChatChannelVisibility;
  team: ChatTeamSummary | null;
  owner: ChatUserSummary;
  /** `null` only for a non-participant creator of a TEAM channel. */
  viewerRole: ChatParticipantRole | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  sequence: string;
  body: string;
  author: ChatUserSummary;
  clientMessageId: string | null;
  createdAt: string;
  reactions: ChatReactionSummary[];
}

export interface ChatMessagePreview {
  id: string;
  sequence: string;
  preview: string;
  author: ChatUserSummary;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  type: ChatConversationType;
  title: string;
  participants: ChatParticipant[];
  channel: ChatChannelSummary | null;
  lastMessage: ChatMessagePreview | null;
  lastMessageAt: string | null;
  sequenceCounter: string;
  lastReadSequence: string;
  unreadCount: number;
  createdAt: string;
}

export interface ChatConversationPage {
  data: ChatConversation[];
  meta: PaginationMeta;
}

export interface ChatMessagePage {
  data: ChatMessage[];
  meta: {
    limit: number;
    hasMore: boolean;
    nextOlderCursor: string | null;
    nextNewerCursor: string | null;
  };
}

export interface CreateDirectConversationResponse {
  conversation: ChatConversation;
  created: boolean;
}

export interface SendMessageResponse {
  message: ChatMessage;
  created: boolean;
}

export interface MarkReadResponse {
  lastReadSequence: string;
  lastReadAt: string;
  unreadCount: number;
}

export interface ReactionMutationResponse {
  messageId: string;
  reactions: ChatReactionSummary[];
}

export interface ChatRecipient {
  id: string;
  name: string;
  role: UserRole;
  team: ChatTeamSummary | null;
  dmEligible: boolean;
}

export interface ChatRecipientListResponse {
  data: ChatRecipient[];
  meta: { limit: number; hasMore: boolean };
}

export interface ChatChannelListItem {
  id: string;
  name: string;
  description: string | null;
  visibility: ChatChannelVisibility;
  team: ChatTeamSummary | null;
  owner: ChatUserSummary;
  joined: boolean;
  canJoin: boolean;
  participantCount: number;
  viewerRole: ChatParticipantRole | null;
  lastMessageAt: string | null;
  createdAt: string;
}

export interface ChatChannelPage {
  data: ChatChannelListItem[];
  meta: PaginationMeta;
}

export interface ChatChannelDetail {
  id: string;
  name: string;
  description: string | null;
  visibility: ChatChannelVisibility;
  team: ChatTeamSummary | null;
  owner: ChatUserSummary;
  viewerRole: ChatParticipantRole | null;
  participants: ChatParticipant[];
  lastMessageAt: string | null;
  sequenceCounter: string;
  lastReadSequence: string;
  unreadCount: number;
  createdAt: string;
}

export interface ChatPresenceResponse {
  visibility: ChatPresenceVisibility;
  lastSeenAt: string | null;
}

export interface ChatSearchConversationSummary {
  id: string;
  type: ChatConversationType;
  title: string;
  channel: {
    name: string;
    visibility: ChatChannelVisibility;
    team: ChatTeamSummary | null;
  } | null;
  counterpart: ChatUserSummary | null;
}

export interface ChatSearchResult {
  messageId: string;
  conversation: ChatSearchConversationSummary;
  author: ChatUserSummary;
  excerpt: string;
  sequence: string;
  createdAt: string;
  relevance: number | null;
}

export interface ChatSearchResponse {
  data: ChatSearchResult[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    sort: ChatSearchSort;
    query: string | null;
  };
}

export interface ChatSummaryActionItem {
  action: string;
  ownerMentioned: string | null;
  dueDateMentioned: string | null;
  sourceSequences: string[];
}

export interface ChatSummaryResponse {
  conversationId: string;
  range: ConnectSummaryRange;
  isEmpty: boolean;
  window: { from: string | null; to: string | null };
  messages: {
    count: number;
    truncated: boolean;
    firstSequence: string | null;
    lastSequence: string | null;
    firstMessageAt: string | null;
    lastMessageAt: string | null;
    limits: { maxMessages: number; maxCharacters: number };
  };
  summary: string | null;
  highlights: string[];
  actionItems: ChatSummaryActionItem[];
  limitations: string[];
  meta: {
    provider: string | null;
    model: string | null;
    attempts: number;
    latencyMs: number;
  };
}

/* ------------------------------------------------------------------ */
/* Request inputs                                                       */
/* ------------------------------------------------------------------ */

export interface ListConversationsParams {
  page?: number;
  limit?: number;
}

export interface ListChannelsParams {
  page?: number;
  limit?: number;
  visibility?: ChatChannelVisibility;
}

export interface ListMessagesParams {
  before?: string;
  after?: string;
  limit?: number;
}

export interface ListRecipientsParams {
  search?: string;
  limit?: number;
}

export interface CreateChannelInput {
  name: string;
  description?: string;
  visibility: ChatChannelVisibility;
  teamId?: string;
}

export interface UpdateChannelInput {
  name?: string;
  description?: string;
}

export interface SearchMessagesParams {
  q?: string;
  conversationId?: string;
  senderId?: string;
  from?: string;
  to?: string;
  sort?: ChatSearchSort;
  page?: number;
  limit?: number;
}

export interface SummarizeConversationInput {
  range: ConnectSummaryRange;
  from?: string;
  to?: string;
}

export interface SendMessageInput {
  body: string;
  clientMessageId: string;
}

/* ------------------------------------------------------------------ */
/* Real-time contracts                                                  */
/* ------------------------------------------------------------------ */

export type ConnectConnectionState =
  "IDLE" | "CONNECTING" | "ONLINE" | "RECONNECTING" | "OFFLINE" | "UNAUTHORIZED";

export interface ConnectReadyEvent {
  user: { id: string; role: UserRole; status: UserStatus };
  presence: ConnectPresenceStatus;
  heartbeatIntervalMs: number;
  typingTimeoutMs: number;
}

export interface MessageCreatedEvent {
  conversationId: string;
  message: ChatMessage;
}

export interface ReadUpdatedEvent {
  conversationId: string;
  userId: string;
  lastReadSequence: string;
  lastReadAt: string;
}

export interface ReactionChangedEvent {
  conversationId: string;
  messageId: string;
  actorId: string;
  emoji: string;
  action: "ADDED" | "REMOVED";
  reactions: Array<{ emoji: string; count: number }>;
}

export interface TypingChangedEvent {
  conversationId: string;
  userId: string;
  typing: boolean;
}

export interface PresenceChangedEvent {
  userId: string;
  status: ConnectPresenceStatus;
}

export interface ConversationUpdatedEvent {
  conversationId: string;
  available: boolean;
  title?: string;
}

export interface SocketAck<T> {
  ok: true;
  data: T;
}
