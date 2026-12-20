import { apiRequest } from "@/lib/api";
import type {
  AssistantConversation,
  AssistantConversationPage,
  AssistantMessagePage,
  DeleteAssistantConversationResponse,
  SendAssistantMessageResponse,
} from "../types/open-ops.types";

interface RequestOptions {
  signal?: AbortSignal;
}

const conversationPath = (conversationId: string): string =>
  `/assistant/conversations/${encodeURIComponent(conversationId)}`;

/**
 * Open Ops REST surface (AI-OPS-B1).
 *
 * One function per approved backend route. Ownership is derived from the
 * session cookie on the server, so no function accepts a user/owner id, role
 * or system message field. Message sends carry only `{ content }`.
 */
export const openOpsApi = {
  createConversation: (input?: { title?: string }, options?: RequestOptions) => {
    const json = input?.title !== undefined ? { title: input.title } : {};
    return apiRequest<AssistantConversation>("/assistant/conversations", {
      method: "POST",
      json,
      signal: options?.signal,
    });
  },

  listConversations: (
    params: { page: number; limit: number },
    options?: RequestOptions,
  ): Promise<AssistantConversationPage> =>
    apiRequest<AssistantConversationPage>("/assistant/conversations", {
      method: "GET",
      query: { page: params.page, limit: params.limit },
      signal: options?.signal,
    }),

  getConversation: (conversationId: string, options?: RequestOptions) =>
    apiRequest<AssistantConversation>(conversationPath(conversationId), {
      method: "GET",
      signal: options?.signal,
    }),

  renameConversation: (conversationId: string, input: { title: string }) =>
    apiRequest<AssistantConversation>(conversationPath(conversationId), {
      method: "PATCH",
      json: { title: input.title },
    }),

  deleteConversation: (conversationId: string) =>
    apiRequest<DeleteAssistantConversationResponse>(conversationPath(conversationId), {
      method: "DELETE",
      query: { confirm: "true" },
    }),

  listMessages: (
    conversationId: string,
    params: { page: number; limit: number },
    options?: RequestOptions,
  ): Promise<AssistantMessagePage> =>
    apiRequest<AssistantMessagePage>(`${conversationPath(conversationId)}/messages`, {
      method: "GET",
      query: { page: params.page, limit: params.limit },
      signal: options?.signal,
    }),

  sendMessage: (
    conversationId: string,
    input: { content: string },
  ): Promise<SendAssistantMessageResponse> =>
    apiRequest<SendAssistantMessageResponse>(`${conversationPath(conversationId)}/messages`, {
      method: "POST",
      json: { content: input.content },
    }),
};
