import type { AskOperixResponse } from "@/features/assistant";
import type { PaginatedResponse } from "@/types/pagination";

export type AssistantMessageRole = "USER" | "ASSISTANT";

export interface AssistantConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string | null;
}

export interface AssistantMessage {
  id: string;
  conversationId: string;
  sequence: number;
  role: AssistantMessageRole;
  content: string;
  createdAt: string;
  response: AskOperixResponse | null;
}

export type AssistantConversationPage = PaginatedResponse<AssistantConversation>;
export type AssistantMessagePage = PaginatedResponse<AssistantMessage>;

export interface SendAssistantMessageResponse {
  conversation: AssistantConversation;
  userMessage: AssistantMessage;
  assistantMessage: AssistantMessage;
}

export interface DeleteAssistantConversationResponse {
  id: string;
  deleted: true;
}

export interface PendingAssistantTurn {
  /** Active composer key, or the conversation id once creation completes. */
  key: string;
  content: string;
}
