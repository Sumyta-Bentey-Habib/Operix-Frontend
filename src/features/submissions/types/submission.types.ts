import type { SubmissionAttachmentResponse } from "@/features/files";

export interface Submission {
  id: string;
  taskId: string;
  submittedById: string;
  submittedBy?: { id?: string; name?: string | null } | null;
  version: number;
  editRevision: number;
  submissionText: string | null;
  submittedAt: string;
  createdAt: string;
  updatedAt: string;
  lastEditedBy?: { id: string; name: string } | null;
  attachments?: SubmissionAttachmentResponse[];
}

export interface SubmissionRevision {
  id: string;
  revision: number;
  submissionText: string | null;
  author: { id: string; name: string };
  createdAt: string;
}

export interface CreateSubmissionInput {
  submissionText: string;
  files: File[];
}

export interface UpdateSubmissionInput {
  submissionText: string;
  expectedRevision?: number;
}
