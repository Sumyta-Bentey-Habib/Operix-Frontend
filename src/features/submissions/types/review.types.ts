export type TaskReviewAction = "APPROVE" | "REQUEST_REVISION";

export interface TaskReview {
  id: string;
  submissionId: string;
  reviewerId: string;
  action: TaskReviewAction;
  feedback: string | null;
  reviewedAt: string;
  createdAt: string;
}

export interface CreateReviewInput {
  action: TaskReviewAction;
  feedback?: string;
}

export interface PendingReviewItem {
  submissionId: string;
  taskId: string;
  taskTitle: string;
  taskStatus: "SUBMITTED" | "RESUBMITTED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueAt: string | null;
  team: { id: string; name: string } | null;
  submittedBy: { id: string; name: string } | null;
  version: number;
  editRevision: number;
  submittedAt: string;
}
