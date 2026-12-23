"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/ui/Modal";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/context/AuthContext";
import { useMembers } from "@/features/members/hooks/use-members";
import { useTask } from "@/features/tasks/hooks/use-task";
import { useFileStorageCapabilities, type SubmissionAttachmentResponse } from "@/features/files";
import { isOperixApiError } from "@/lib/api";
import {
  canRequestSubmissionAiReview,
  canReviewTaskSubmission,
  getSubmissionEditState,
} from "@/lib/auth/permissions";
import { formatDisplayDate } from "@/utils/date";
import { reviewApi } from "../../api/review.api";
import { submissionApi } from "../../api/submission.api";
import { useSubmission } from "../../hooks/use-submission";
import type { CreateReviewInput } from "../../types/review.types";
import type { SubmissionRevision } from "../../types/submission.types";
import { validateSubmissionFileSelection } from "../../utils/submission-file-validation";
import { getSubmissionErrorView } from "../submission-errors";
import { ReviewDialog } from "../ReviewDialog";
import { SubmissionAttachments } from "../SubmissionAttachments";

export interface SubmissionDetailsProps {
  submissionId: string;
}

export const SubmissionDetails = ({ submissionId }: SubmissionDetailsProps) => {
  const { viewer } = useAuth();
  const { submission, setSubmission, loading, error, refresh } = useSubmission(submissionId);
  const { task, refresh: refreshTask } = useTask(submission?.taskId ?? "");
  const { members } = useMembers();
  const { capabilities } = useFileStorageCapabilities();
  const [latestVersion, setLatestVersion] = useState<number | null>(null);
  const [revisions, setRevisions] = useState<SubmissionRevision[]>([]);
  const [revisionsLoading, setRevisionsLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editText, setEditText] = useState("");
  const [editPending, setEditPending] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewPending, setReviewPending] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [mutationPending, setMutationPending] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);

  useEffect(() => {
    if (!submission?.taskId) return;
    const controller = new AbortController();
    void submissionApi
      .listForTask(submission.taskId, { page: 1, limit: 1 }, { signal: controller.signal })
      .then((response) => setLatestVersion(response.data[0]?.version ?? null))
      .catch(() => setLatestVersion(null));
    return () => controller.abort();
  }, [submission?.taskId, submission?.updatedAt]);

  useEffect(() => {
    if (!submission?.id) return;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      setRevisionsLoading(true);
      void submissionApi
        .listRevisions(submission.id, { signal: controller.signal })
        .then((next) => {
          if (!controller.signal.aborted) setRevisions(next);
        })
        .catch(() => {
          if (!controller.signal.aborted) setRevisions([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setRevisionsLoading(false);
        });
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [submission?.id, submission?.updatedAt, submission?.editRevision]);

  if (loading) return <LoadingState message="Loading Submission..." />;

  if (error || !submission) {
    const view = getSubmissionErrorView(error);
    return (
      <ErrorState
        title={
          isOperixApiError(error) && error.code === "SUBMISSION_NOT_FOUND"
            ? "Submission unavailable"
            : view.title
        }
        message={view.message}
        onRetry={() => void refresh()}
      />
    );
  }

  const submitterName =
    submission.submittedBy?.name ??
    (task?.responsible?.id === submission.submittedById ? task.responsible.name : null) ??
    (task?.owner?.id === submission.submittedById ? task.owner.name : null) ??
    members.find((m) => m.id === submission.submittedById)?.name ??
    submission.attachments?.find((att) => att.file.uploadedBy?.id === submission.submittedById)
      ?.file.uploadedBy?.name ??
    "Unknown member";
  const editState =
    viewer && task && latestVersion !== null
      ? getSubmissionEditState(viewer, task, submission, submission.version === latestVersion)
      : { canEdit: false as const, reason: "WORKFLOW_LOCKED" as const };
  const canReview =
    viewer !== null &&
    task !== null &&
    latestVersion !== null &&
    submission.version === latestVersion &&
    canReviewTaskSubmission(viewer, task);
  const deadlineLabel = task?.dueAt
    ? `Editable until: ${formatDisplayDate(task.dueAt)}`
    : "No deadline. Editable until review.";
  const storageAvailable = capabilities?.enabled !== false;

  const reconcile = async () => {
    await Promise.all([refresh(), refreshTask()]);
  };

  const handleEdit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editState.canEdit || editPending || editText.trim().length === 0) return;
    setEditPending(true);
    setMutationError(null);
    try {
      const updated = await submissionApi.update(submission.id, {
        submissionText: editText.trim(),
        expectedRevision: submission.editRevision,
      });
      setSubmission(updated);
      setEditOpen(false);
      await reconcile();
    } catch (updateError) {
      setMutationError(getSubmissionErrorView(updateError).message);
      await reconcile();
    } finally {
      setEditPending(false);
    }
  };

  const handleReview = async (input: CreateReviewInput): Promise<boolean> => {
    if (reviewPending) return false;
    setReviewPending(true);
    setReviewError(null);
    try {
      await reviewApi.create(submission.id, input);
      setReviewOpen(false);
      await reconcile();
      return true;
    } catch (reviewFailure) {
      setReviewError(getSubmissionErrorView(reviewFailure).message);
      await reconcile();
      return false;
    } finally {
      setReviewPending(false);
    }
  };

  const handleUpload = async (files: File[]): Promise<boolean> => {
    if (!editState.canEdit || mutationPending) return false;
    const validation = validateSubmissionFileSelection(files);
    const invalidFile = validation.selectedFiles.find((selected) => selected.error);
    const remainingSlots = 5 - (submission.attachments?.length ?? 0);
    if (validation.fileError || invalidFile?.error) {
      setMutationError(validation.fileError ?? invalidFile?.error ?? "Invalid file selection.");
      return false;
    }
    if (files.length > remainingSlots) {
      setMutationError("A Submission can contain at most five attachments.");
      return false;
    }

    setMutationPending(true);
    setMutationError(null);
    try {
      await submissionApi.uploadAttachments(submission.id, files);
      await reconcile();
      return true;
    } catch (uploadError) {
      setMutationError(getSubmissionErrorView(uploadError).message);
      await reconcile();
      return false;
    } finally {
      setMutationPending(false);
    }
  };

  const handleDelete = async (attachment: SubmissionAttachmentResponse) => {
    if (!editState.canEdit || mutationPending) return;
    setMutationPending(true);
    setMutationError(null);
    try {
      await submissionApi.deleteAttachment(submission.id, attachment.file.id);
      await reconcile();
    } catch (deleteError) {
      setMutationError(getSubmissionErrorView(deleteError).message);
      await reconcile();
    } finally {
      setMutationPending(false);
    }
  };

  return (
    <section className="grid gap-5">
      <Link
        className="inline-flex w-fit items-center gap-2 rounded-xl border border-(--border-default) bg-(--bg-card-subtle) px-4 py-2 text-xs font-bold text-(--text-primary) transition-all duration-200 hover:border-(--border-hover) hover:bg-(--bg-card-hover)"
        href={`/tasks/${submission.taskId}`}
      >
        ← Back to Task
      </Link>

      <article className="grid gap-4 rounded-[18px] border border-(--border-default) bg-(--bg-card) p-5 shadow-(--card-shadow)">
        <header>
          <p className="text-[0.78rem] font-extrabold uppercase tracking-wider text-(--primary-emerald)">
            Submission Detail
          </p>
          <h1 className="flex flex-wrap items-center gap-2 text-[1.45rem] font-black text-(--text-primary)">
            Version {submission.version}
            <span className="rounded-full border border-(--border-default) bg-(--bg-card-subtle) px-2.5 py-0.5 text-xs font-bold text-(--text-secondary)">
              Revision {submission.editRevision}
            </span>
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {canReview && (
              <button
                type="button"
                className="rounded-xl border border-brand/70 bg-linear-to-b from-brand to-brand-hover px-4 py-2 text-sm font-bold text-(--text-on-primary)"
                onClick={() => {
                  setReviewError(null);
                  setReviewOpen(true);
                }}
              >
                Review Submission
              </button>
            )}
            {editState.canEdit && (
              <button
                type="button"
                className="rounded-xl bg-(--primary-emerald) px-4 py-2 text-sm font-bold text-(--text-on-primary)"
                onClick={() => {
                  setEditText(submission.submissionText ?? "");
                  setMutationError(null);
                  setEditOpen(true);
                }}
              >
                Edit Submission
              </button>
            )}
            <span className="text-xs font-semibold text-(--text-secondary)">
              {!editState.canEdit && editState.reason === "DEADLINE_PASSED"
                ? "Submission locked after deadline."
                : !editState.canEdit && editState.reason === "NOT_LATEST"
                  ? "Only the latest submission version can be edited."
                  : !editState.canEdit && editState.reason === "NOT_AUTHORIZED"
                    ? "Only the submission author can edit this submission."
                    : editState.canEdit
                      ? deadlineLabel
                      : "Submission is locked in the current workflow state."}
            </span>
          </div>
        </header>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
          <div>
            <dt className="text-[0.75rem] font-extrabold uppercase text-(--text-muted)">
              Submitted By
            </dt>
            <dd className="mt-1 text-sm font-semibold text-(--text-primary)">{submitterName}</dd>
          </div>
          <div>
            <dt className="text-[0.75rem] font-extrabold uppercase text-(--text-muted)">
              Last Edited
            </dt>
            <dd className="mt-1 text-sm font-semibold text-(--text-primary)">
              {submission.lastEditedBy
                ? `${submission.lastEditedBy.name} · ${formatDisplayDate(submission.updatedAt)}`
                : "Not edited"}
            </dd>
          </div>
          <div>
            <dt className="text-[0.75rem] font-extrabold uppercase text-(--text-muted)">
              Submitted At
            </dt>
            <dd className="mt-1 text-sm font-semibold text-(--text-primary)">
              {formatDisplayDate(submission.submittedAt)}
            </dd>
          </div>
          <div>
            <dt className="text-[0.75rem] font-extrabold uppercase text-(--text-muted)">Created</dt>
            <dd className="mt-1 text-sm font-semibold text-(--text-primary)">
              {formatDisplayDate(submission.createdAt)}
            </dd>
          </div>
        </dl>
        <div className="border-t border-(--border-subtle) pt-3">
          <h2 className="text-sm font-bold text-(--text-primary)">Submission Text</h2>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-(--text-secondary)">
            {submission.submissionText ?? "No submission text provided."}
          </p>
        </div>
      </article>

      <section
        aria-label="Revision History"
        className="grid gap-3 rounded-[18px] border border-(--border-default) bg-(--bg-card) p-5"
      >
        <div>
          <h2 className="text-[1.05rem] font-bold text-(--text-primary)">Revision History</h2>
          <p className="text-xs text-(--text-secondary)">
            Version tracks submission attempts. Revision tracks saved text edits within this
            version.
          </p>
        </div>
        {revisionsLoading ? (
          <p className="text-sm text-(--text-secondary)" role="status">
            Loading revision history...
          </p>
        ) : revisions.length === 0 ? (
          <p className="text-sm text-(--text-secondary)">
            No revision snapshots are available for this Submission.
          </p>
        ) : (
          <ol className="grid gap-2.5">
            {[...revisions].reverse().map((revision) => (
              <li
                key={revision.id}
                className="rounded-xl border border-(--border-subtle) bg-(--bg-card-subtle) p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-(--primary-emerald)">
                    {revision.revision === 0
                      ? "Initial submission"
                      : `Revision ${revision.revision}`}
                  </span>
                  <span className="text-[11px] font-medium text-(--text-secondary)">
                    {revision.author.name} · {formatDisplayDate(revision.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-(--text-secondary)">
                  {revision.submissionText ?? "No submission text provided."}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <SubmissionAttachments
        attachments={submission.attachments ?? []}
        canEdit={editState.canEdit}
        storageAvailable={storageAvailable}
        pending={mutationPending}
        mutationError={mutationError}
        contextLabel={`Submission version ${submission.version}`}
        onUpload={handleUpload}
        onDelete={handleDelete}
      />

      <Modal
        open={editOpen}
        title="Edit Submission"
        description={deadlineLabel}
        onClose={() => !editPending && setEditOpen(false)}
      >
        <form className="grid gap-4" onSubmit={handleEdit}>
          <label className="grid gap-2 text-sm font-bold text-(--text-primary)">
            Submission text
            <textarea
              rows={8}
              maxLength={12000}
              required
              value={editText}
              onChange={(event) => setEditText(event.target.value)}
              className="rounded-xl border border-(--border-default) bg-(--bg-input) p-3 text-sm text-(--text-primary)"
            />
          </label>
          {mutationError && (
            <p className="font-semibold text-(--destructive)" role="alert">
              {mutationError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="rounded-xl border border-(--border-default) px-4 py-2 text-sm font-bold"
              onClick={() => setEditOpen(false)}
              disabled={editPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-(--primary-emerald) px-4 py-2 text-sm font-bold text-(--text-on-primary)"
              disabled={editPending || editText.trim().length === 0}
            >
              {editPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </Modal>

      <ReviewDialog
        submission={reviewOpen ? submission : null}
        pending={reviewPending}
        error={reviewError}
        canAnalyzeAi={Boolean(viewer && task && canRequestSubmissionAiReview(viewer, task))}
        onSubmit={handleReview}
        onClose={() => !reviewPending && setReviewOpen(false)}
      />
    </section>
  );
};
