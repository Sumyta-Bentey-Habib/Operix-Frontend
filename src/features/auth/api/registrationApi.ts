import { apiRequest } from "@/lib/api";
import type { PaginatedResponse } from "@/types/pagination";
import type {
  ApproveRegistrationInput,
  ApproveRegistrationResult,
  RegistrationRequest,
  RegistrationRequestStatus,
  RejectRegistrationInput,
  ResendSetupResult,
  SetupPasswordInput,
  SignupRequestInput,
} from "../types/registration.types";

export const registrationApi = {
  submitSignupRequest: (
    input: SignupRequestInput,
    options?: { signal?: AbortSignal },
  ): Promise<{ message: string; requestId?: string }> =>
    apiRequest("/registration-requests", {
      method: "POST",
      json: {
        name: input.name,
        email: input.email,
      },
      signal: options?.signal,
    }),

  listRequests: (
    params?: {
      page?: number;
      limit?: number;
      status?: RegistrationRequestStatus;
      q?: string;
    },
    options?: { signal?: AbortSignal },
  ): Promise<PaginatedResponse<RegistrationRequest>> =>
    apiRequest("/registration-requests", {
      query: {
        page: params?.page,
        limit: params?.limit,
        status: params?.status,
        q: params?.q,
      },
      signal: options?.signal,
    }),

  /**
   * Server-side totals per review state.
   *
   * The registration list endpoint already exposes `meta.total` for a filtered
   * status, so the review summary is composed from real counts instead of a
   * fabricated metric. Each call asks for a single row; only the total is used.
   * This deliberately bypasses `listRequests` so a consumer that spies on the
   * list method (tests, instrumentation) is not affected.
   */
  getStatusCounts: async (options?: {
    signal?: AbortSignal;
  }): Promise<Record<"PENDING" | "APPROVED" | "REJECTED", number>> => {
    const count = async (status: RegistrationRequestStatus) => {
      const response: PaginatedResponse<RegistrationRequest> = await apiRequest(
        "/registration-requests",
        {
          query: { status, limit: 1 },
          signal: options?.signal,
        },
      );
      return response.meta.total;
    };

    const [pending, approved, rejected] = await Promise.all([
      count("PENDING"),
      count("APPROVED"),
      count("REJECTED"),
    ]);

    return { PENDING: pending, APPROVED: approved, REJECTED: rejected };
  },

  getRequest: (
    requestId: string,
    options?: { signal?: AbortSignal },
  ): Promise<RegistrationRequest> =>
    apiRequest(`/registration-requests/${encodeURIComponent(requestId)}`, {
      method: "GET",
      signal: options?.signal,
    }),

  approveRequest: (
    requestId: string,
    input: ApproveRegistrationInput,
    options?: { signal?: AbortSignal },
  ): Promise<ApproveRegistrationResult> =>
    apiRequest(`/registration-requests/${encodeURIComponent(requestId)}/approve`, {
      method: "POST",
      json: {
        role: input.role,
        employeeId: input.employeeId || undefined,
        designation: input.designation || undefined,
        teamId: input.teamId || undefined,
      },
      signal: options?.signal,
    }),

  resendSetup: (
    requestId: string,
    options?: { signal?: AbortSignal },
  ): Promise<ResendSetupResult> =>
    apiRequest(`/registration-requests/${encodeURIComponent(requestId)}/resend-setup`, {
      method: "POST",
      signal: options?.signal,
    }),

  rejectRequest: (
    requestId: string,
    input: RejectRegistrationInput,
    options?: { signal?: AbortSignal },
  ): Promise<{ success?: boolean; message?: string }> =>
    apiRequest(`/registration-requests/${encodeURIComponent(requestId)}/reject`, {
      method: "POST",
      json: {
        reason: input.reason || "Registration request rejected by administrator.",
      },
      signal: options?.signal,
    }),

  setupPassword: (
    input: SetupPasswordInput,
    options?: { signal?: AbortSignal },
  ): Promise<{ success?: boolean; message?: string }> =>
    apiRequest("/auth/reset-password", {
      method: "POST",
      json: {
        newPassword: input.password,
        token: input.token,
      },
      signal: options?.signal,
    }),
};
