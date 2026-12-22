import { apiRequest } from "@/lib/api";
import type { PaginatedResponse } from "@/types/pagination";
import type {
  AdminPromotionMyStatus,
  AdminPromotionRequest,
  AdminPromotionRequestStatus,
} from "../types/admin-promotion.types";

export const adminPromotionApi = {
  getMyStatus: (options?: { signal?: AbortSignal }): Promise<AdminPromotionMyStatus> =>
    apiRequest("/admin-promotion-requests/me", {
      signal: options?.signal,
    }),

  createRequest: (reason: string): Promise<AdminPromotionRequest> =>
    apiRequest("/admin-promotion-requests", {
      method: "POST",
      json: { reason: reason.trim() },
    }),

  list: (
    params: {
      page?: number;
      limit?: number;
      status?: AdminPromotionRequestStatus;
      q?: string;
    } = {},
    options?: { signal?: AbortSignal },
  ): Promise<PaginatedResponse<AdminPromotionRequest>> =>
    apiRequest("/admin-promotion-requests", {
      query: {
        page: params.page,
        limit: params.limit,
        status: params.status,
        q: params.q?.trim() || undefined,
      },
      signal: options?.signal,
    }),

  getById: (
    requestId: string,
    options?: { signal?: AbortSignal },
  ): Promise<AdminPromotionRequest> =>
    apiRequest(`/admin-promotion-requests/${encodeURIComponent(requestId)}`, {
      signal: options?.signal,
    }),

  approve: (requestId: string, note?: string): Promise<AdminPromotionRequest> =>
    apiRequest(`/admin-promotion-requests/${encodeURIComponent(requestId)}/approve`, {
      method: "POST",
      json: note?.trim() ? { note: note.trim() } : {},
    }),

  reject: (requestId: string, reason?: string): Promise<AdminPromotionRequest> =>
    apiRequest(`/admin-promotion-requests/${encodeURIComponent(requestId)}/reject`, {
      method: "POST",
      json: reason?.trim() ? { reason: reason.trim() } : {},
    }),
};
