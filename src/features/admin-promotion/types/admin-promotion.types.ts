import type { UserRole, UserStatus } from "@/types/auth";

export type AdminPromotionRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface AdminPromotionRequester {
  id: string;
  name: string;
  email: string;
  employeeId: string | null;
  designation: string | null;
  role: UserRole;
  status: UserStatus;
  team: { id: string; name: string } | null;
}

export interface AdminPromotionRequest {
  id: string;
  requestedRole: UserRole;
  reason: string;
  status: AdminPromotionRequestStatus;
  requester: AdminPromotionRequester;
  reviewer: { id: string; name: string } | null;
  reviewReason: string | null;
  decisionAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPromotionMyStatus {
  canRequest: boolean;
  latestRequest: AdminPromotionRequest | null;
  requests: AdminPromotionRequest[];
}
