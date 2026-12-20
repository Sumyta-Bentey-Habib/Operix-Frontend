import { apiRequest } from "@/lib/api";
import type {
  ChatChannelDetail,
  ChatChannelPage,
  ChatConversation,
  ChatConversationPage,
  ChatMessagePage,
  ChatPresenceResponse,
  ChatRecipientListResponse,
  ChatSearchResponse,
  ChatSummaryResponse,
  CreateChannelInput,
  CreateDirectConversationResponse,
  ChatChannelVisibility,
  ListChannelsParams,
  ListConversationsParams,
  ListMessagesParams,
  ListRecipientsParams,
  MarkReadResponse,
  ReactionMutationResponse,
  SearchMessagesParams,
  SendMessageInput,
  SendMessageResponse,
  SummarizeConversationInput,
  UpdateChannelInput,
} from "../types/connect.types";

const SIGNAL = (options?: { signal?: AbortSignal }) => options?.signal;

/**
 * Operix Connect REST surface.
 *
 * One function per approved backend route. No endpoint is invented here: the
 * paths, query names and bodies mirror `connect.controller.ts` and
 * `connect-channel.controller.ts` exactly. The backend derives the actor from
 * the session cookie, so no function accepts a sender/viewer id.
 */
export const connectApi = {
  /* Conversations and Direct Messages */

  listConversations: (params: ListConversationsParams, options?: { signal?: AbortSignal }) =>
    apiRequest<ChatConversationPage>("/connect/conversations", {
      method: "GET",
      query: { page: params.page, limit: params.limit },
      signal: SIGNAL(options),
    }),

  getConversation: (conversationId: string, options?: { signal?: AbortSignal }) =>
    apiRequest<ChatConversation>(`/connect/conversations/${conversationId}`, {
      method: "GET",
      signal: SIGNAL(options),
    }),

  listRecipients: (params: ListRecipientsParams, options?: { signal?: AbortSignal }) =>
    apiRequest<ChatRecipientListResponse>("/connect/recipients", {
      method: "GET",
      query: { search: params.search, limit: params.limit },
      signal: SIGNAL(options),
    }),

  createDirectConversation: (userId: string, options?: { signal?: AbortSignal }) =>
    apiRequest<CreateDirectConversationResponse>("/connect/conversations/direct", {
      method: "POST",
      json: { userId },
      signal: SIGNAL(options),
    }),

  /* Messages, reactions and read positions */

  listMessages: (
    conversationId: string,
    params: ListMessagesParams,
    options?: { signal?: AbortSignal },
  ) =>
    apiRequest<ChatMessagePage>(`/connect/conversations/${conversationId}/messages`, {
      method: "GET",
      query: { before: params.before, after: params.after, limit: params.limit },
      signal: SIGNAL(options),
    }),

  sendMessage: (conversationId: string, input: SendMessageInput) =>
    apiRequest<SendMessageResponse>(`/connect/conversations/${conversationId}/messages`, {
      method: "POST",
      json: input,
    }),

  markRead: (conversationId: string, sequence: string) =>
    apiRequest<MarkReadResponse>(`/connect/conversations/${conversationId}/read`, {
      method: "POST",
      json: { sequence },
    }),

  addReaction: (conversationId: string, messageId: string, emoji: string) =>
    apiRequest<ReactionMutationResponse>(
      `/connect/conversations/${conversationId}/messages/${messageId}/reactions`,
      { method: "POST", json: { emoji } },
    ),

  removeReaction: (conversationId: string, messageId: string, emoji: string) =>
    apiRequest<ReactionMutationResponse>(
      `/connect/conversations/${conversationId}/messages/${messageId}/reactions`,
      { method: "DELETE", query: { emoji } },
    ),

  /* Channels */

  listChannels: (params: ListChannelsParams, options?: { signal?: AbortSignal }) =>
    apiRequest<ChatChannelPage>("/connect/channels", {
      method: "GET",
      query: { page: params.page, limit: params.limit, visibility: params.visibility },
      signal: SIGNAL(options),
    }),

  createChannel: (input: CreateChannelInput) =>
    apiRequest<ChatChannelDetail>("/connect/channels", {
      method: "POST",
      json: input,
    }),

  getChannel: (conversationId: string, options?: { signal?: AbortSignal }) =>
    apiRequest<ChatChannelDetail>(`/connect/channels/${conversationId}`, {
      method: "GET",
      signal: SIGNAL(options),
    }),

  updateChannel: (conversationId: string, input: UpdateChannelInput) =>
    apiRequest<ChatChannelDetail>(`/connect/channels/${conversationId}`, {
      method: "PATCH",
      json: input,
    }),

  joinChannel: (conversationId: string) =>
    apiRequest<ChatChannelDetail>(`/connect/channels/${conversationId}/join`, {
      method: "POST",
    }),

  addChannelParticipant: (conversationId: string, userId: string) =>
    apiRequest<ChatChannelDetail>(`/connect/channels/${conversationId}/participants`, {
      method: "POST",
      json: { userId },
    }),

  removeChannelParticipant: (conversationId: string, userId: string) =>
    apiRequest<ChatChannelDetail>(`/connect/channels/${conversationId}/participants/${userId}`, {
      method: "DELETE",
    }),

  leaveChannel: (conversationId: string) =>
    apiRequest<{ left: true }>(`/connect/channels/${conversationId}/leave`, {
      method: "POST",
    }),

  transferChannelOwnership: (conversationId: string, userId: string) =>
    apiRequest<ChatChannelDetail>(`/connect/channels/${conversationId}/transfer-ownership`, {
      method: "POST",
      json: { userId },
    }),

  /* Presence, search and AI summaries */

  getPresence: (options?: { signal?: AbortSignal }) =>
    apiRequest<ChatPresenceResponse>("/connect/presence", {
      method: "GET",
      signal: SIGNAL(options),
    }),

  updatePresence: (visibility: ChatPresenceResponse["visibility"]) =>
    apiRequest<ChatPresenceResponse>("/connect/presence", {
      method: "PATCH",
      json: { visibility },
    }),

  searchMessages: (params: SearchMessagesParams, options?: { signal?: AbortSignal }) =>
    apiRequest<ChatSearchResponse>("/connect/search", {
      method: "GET",
      query: {
        q: params.q,
        conversationId: params.conversationId,
        senderId: params.senderId,
        from: params.from,
        to: params.to,
        sort: params.sort,
        page: params.page,
        limit: params.limit,
      },
      signal: SIGNAL(options),
    }),

  summarizeConversation: (conversationId: string, input: SummarizeConversationInput) =>
    apiRequest<ChatSummaryResponse>(`/connect/conversations/${conversationId}/summary`, {
      method: "POST",
      json: input,
    }),
};

export type ConnectVisibility = ChatChannelVisibility;
