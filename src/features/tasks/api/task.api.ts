import { apiRequest } from "@/lib/api";
import type { PaginatedResponse } from "@/types/pagination";
import type {
  AssignTaskInput,
  BulkRecipientOption,
  CancelDistributionResponse,
  CancelTaskInput,
  CompleteTaskInput,
  CreateBulkTaskInput,
  CreateBulkTaskResponse,
  BulkRecipientPreviewResponse,
  CreateTaskInput,
  GenerateTaskAiDraftInput,
  RescheduleDistributionInput,
  TaskAiDraft,
  TaskAssignmentRecommendationResponse,
  Task,
  TaskBatchRecipientMode,
  TaskCategory,
  TaskListQuery,
  TaskRecurrenceSummary,
  TaskStatusHistoryEntry,
  UpdateTaskInput,
  UpdateTaskRecurrenceInput,
  UpdateTaskSelfClaimInput,
} from "../types/task.types";

export const taskApi = {
  list: (
    query: TaskListQuery,
    options?: { signal?: AbortSignal },
  ): Promise<PaginatedResponse<Task>> =>
    apiRequest("/tasks", {
      query: { ...query },
      signal: options?.signal,
    }),

  getById: (taskId: string, options?: { signal?: AbortSignal }): Promise<Task> =>
    apiRequest(`/tasks/${taskId}`, {
      signal: options?.signal,
    }),

  getHistory: (
    taskId: string,
    params: { page: number; limit: number },
    options?: { signal?: AbortSignal },
  ): Promise<PaginatedResponse<TaskStatusHistoryEntry>> =>
    apiRequest(`/tasks/${taskId}/history`, {
      query: {
        page: params.page,
        limit: params.limit,
      },
      signal: options?.signal,
    }),

  create: (input: CreateTaskInput): Promise<Task> =>
    apiRequest("/tasks", {
      method: "POST",
      json: input,
    }),

  update: (taskId: string, input: UpdateTaskInput): Promise<Task> =>
    apiRequest(`/tasks/${taskId}`, {
      method: "PATCH",
      json: input,
    }),

  cancel: (taskId: string, input?: CancelTaskInput): Promise<Task> =>
    apiRequest(`/tasks/${taskId}/cancel`, {
      method: "POST",
      json: { ...(input?.note?.trim() ? { note: input.note.trim() } : {}) },
    }),

  listCategories: (options?: { signal?: AbortSignal }): Promise<TaskCategory[]> =>
    apiRequest("/tasks/categories", {
      signal: options?.signal,
    }),

  createBulk: (input: CreateBulkTaskInput): Promise<CreateBulkTaskResponse> =>
    apiRequest("/tasks/bulk", {
      method: "POST",
      json: input,
    }),

  /**
   * Read-only eligibility preview. It never creates Tasks, batches, or
   * notifications; creation still validates independently on the server.
   */
  previewBulkRecipients: (
    query: {
      scope: "TEAM" | "GLOBAL";
      teamId?: string;
      recipientMode?: TaskBatchRecipientMode;
      recipientIds?: string[];
    },
    options?: { signal?: AbortSignal },
  ): Promise<BulkRecipientPreviewResponse> =>
    apiRequest("/tasks/bulk/recipients", {
      query: {
        scope: query.scope,
        ...(query.teamId ? { teamId: query.teamId } : {}),
        ...(query.recipientMode ? { recipientMode: query.recipientMode } : {}),
        ...(query.recipientIds && query.recipientIds.length > 0
          ? { recipientIds: query.recipientIds.join(",") }
          : {}),
      },
      signal: options?.signal,
    }),

  getRecipientOptions: (
    query: { scope: "TEAM" | "GLOBAL"; teamId?: string; q?: string },
    options?: { signal?: AbortSignal },
  ): Promise<BulkRecipientOption[]> =>
    apiRequest("/tasks/bulk/recipient-options", {
      query: {
        scope: query.scope,
        ...(query.teamId ? { teamId: query.teamId } : {}),
        ...(query.q?.trim() ? { q: query.q.trim() } : {}),
      },
      signal: options?.signal,
    }),

  /**
   * Produces an advisory draft only. The backend persists nothing here; task
   * creation still goes through `create` above.
   */
  generateAiDraft: (
    input: GenerateTaskAiDraftInput,
    options?: { signal?: AbortSignal },
  ): Promise<TaskAiDraft> =>
    apiRequest("/tasks/ai/draft", {
      method: "POST",
      json: input,
      signal: options?.signal,
    }),

  generateAssignmentRecommendations: (
    taskId: string,
    options?: { signal?: AbortSignal },
  ): Promise<TaskAssignmentRecommendationResponse> =>
    apiRequest(`/tasks/${taskId}/ai-assignment-recommendations`, {
      method: "POST",
      signal: options?.signal,
    }),

  assign: (taskId: string, input: AssignTaskInput): Promise<Task> =>
    apiRequest(`/tasks/${taskId}/assignments`, {
      method: "POST",
      json: {
        responsibleUserId: input.responsibleUserId ?? input.memberId,
        ...(input.note ? { note: input.note } : {}),
      },
    }),

  claim: (taskId: string): Promise<Task> =>
    apiRequest(`/tasks/${taskId}/claim`, {
      method: "POST",
    }),

  updateSelfClaim: (taskId: string, input: UpdateTaskSelfClaimInput): Promise<Task> =>
    apiRequest(`/tasks/${taskId}/self-claim`, {
      method: "PATCH",
      json: input,
    }),

  start: (taskId: string): Promise<Task> =>
    apiRequest(`/tasks/${taskId}/start`, {
      method: "POST",
    }),

  release: (taskId: string): Promise<Task> =>
    apiRequest(`/tasks/${taskId}/release`, {
      method: "POST",
    }),

  complete: (taskId: string, input?: CompleteTaskInput): Promise<Task> =>
    apiRequest(`/tasks/${taskId}/complete`, {
      method: "POST",
      ...(input ? { json: input } : {}),
    }),

  rescheduleDistribution: (taskId: string, input: RescheduleDistributionInput): Promise<Task> =>
    apiRequest(`/tasks/${taskId}/distribution`, {
      method: "PATCH",
      json: input,
    }),

  cancelDistribution: (taskId: string): Promise<CancelDistributionResponse> =>
    apiRequest(`/tasks/${taskId}/distribution/cancel`, {
      method: "POST",
    }),

  getRecurrence: (
    recurrenceId: string,
    options?: { signal?: AbortSignal },
  ): Promise<TaskRecurrenceSummary> =>
    apiRequest(`/task-recurrences/${recurrenceId}`, {
      signal: options?.signal,
    }),

  updateRecurrence: (
    recurrenceId: string,
    input: UpdateTaskRecurrenceInput,
  ): Promise<TaskRecurrenceSummary> =>
    apiRequest(`/task-recurrences/${recurrenceId}`, {
      method: "PATCH",
      json: input,
    }),
};
