"use client";

import { useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import {
  canRequestSubmissionAiReview,
  canResubmitTask,
  canReviewTaskSubmission,
  canSubmitTask,
} from "@/lib/auth/permissions";
import { reviewApi } from "../../api/review.api";
import { submissionApi } from "../../api/submission.api";
import { useTaskSubmissions } from "../../hooks/use-task-submissions";
import type { CreateReviewInput } from "../../types/review.types";
import type { CreateSubmissionInput, Submission } from "../../types/submission.types";
import type { Task } from "@/features/tasks/types/task.types";
import { getSubmissionErrorView, shouldReconcileWorkflowAfterError } from "../submission-errors";
import { ReviewDialog } from "../ReviewDialog";
import { SubmissionFormDialog } from "../SubmissionFormDialog";
import { SubmissionList } from "../SubmissionList";
import { TaskRelatedFiles } from "../TaskRelatedFiles";

export interface TaskSubmissionsProps {
  task: Task;
  onWorkflowRefresh: () => Promise<void> | void;
}

type SubmissionDialogMode = "submit" | "resubmit" | null;

const submissionActionButton =
  "inline-flex h-8 items-center justify-center rounded-[8px] border border-brand/70 bg-linear-to-b from-brand to-brand-hover px-3 text-[11.5px] font-semibold text-ink-onbrand shadow-[0_4px_14px_var(--primary-emerald-glow)] transition-colors hover:from-brand-hover hover:to-brand-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

export const TaskSubmissions = ({ task, onWorkflowRefresh }: TaskSubmissionsProps) => {
  const { viewer } = useAuth();
  const { showToast } = useToast();
  const { submissions, meta, loading, error, setPage, refresh } = useTaskSubmissions(task.id);
  const [submissionDialogMode, setSubmissionDialogMode] = useState<SubmissionDialogMode>(null);
  const [reviewSubmission, setReviewSubmission] = useState<Submission | null>(null);
  const [submissionPending, setSubmissionPending] = useState(false);
  const submissionPendingRef = useRef(false);
  const [reviewPending, setReviewPending] = useState(false);
  const [relatedFilesRefreshKey, setRelatedFilesRefreshKey] = useState(0);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  if (!viewer) return null;

  const canSubmit = canSubmitTask(viewer, task);
  const canResubmit = canResubmitTask(viewer, task);

  const refreshWorkflow = async () => {
    await onWorkflowRefresh();
    await refresh();
    setRelatedFilesRefreshKey((value) => value + 1);
  };

  const reconcileAfterError = async (workflowError: unknown) => {
    if (shouldReconcileWorkflowAfterError(workflowError)) {
      await refreshWorkflow();
    }
  };

  const handleSubmit = async (input: CreateSubmissionInput): Promise<boolean> => {
    if (submissionPending || submissionPendingRef.current) return false;

    const isEligible =
      submissionDialogMode === "submit"
        ? canSubmitTask(viewer, task)
        : submissionDialogMode === "resubmit"
          ? canResubmitTask(viewer, task)
          : false;

    if (!isEligible) {
      setSubmissionError("This task is not currently eligible for submission.");
      await refreshWorkflow();
      return false;
    }

    submissionPendingRef.current = true;
    setSubmissionPending(true);
    setSubmissionError(null);

    try {
      await submissionApi.create(task.id, input);
      const wasResubmission = submissionDialogMode === "resubmit";
      setSubmissionDialogMode(null);
      showToast(
        wasResubmission
          ? {
              title: "Work Resubmitted Successfully",
              message: "Your revised submission has been received and is awaiting review.",
              tone: "positive",
            }
          : {
              title: "Work Submitted Successfully",
              message: "Your submission has been received and is awaiting review.",
              tone: "positive",
            },
      );
      await refreshWorkflow();
      return true;
    } catch (submitError) {
      setSubmissionError(getSubmissionErrorView(submitError).message);
      await reconcileAfterError(submitError);
      return false;
    } finally {
      submissionPendingRef.current = false;
      setSubmissionPending(false);
    }
  };

  const handleReview = async (input: CreateReviewInput): Promise<boolean> => {
    if (!reviewSubmission || reviewPending) return false;
    setReviewPending(true);
    setReviewError(null);

    try {
      await reviewApi.create(reviewSubmission.id, input);
      setReviewSubmission(null);
      if (input.action === "REQUEST_REVISION") {
        showToast({
          title: "Revision Requested",
          message: "The Member has been notified and can revise and resubmit the work.",
          tone: "info",
        });
      } else {
        showToast({
          title: "Task Approved",
          message: "The Task is completed and the Member has been notified.",
          tone: "positive",
        });
      }
      await refreshWorkflow();
      return true;
    } catch (reviewFailure) {
      setReviewError(getSubmissionErrorView(reviewFailure).message);
      await reconcileAfterError(reviewFailure);
      return false;
    } finally {
      setReviewPending(false);
    }
  };

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3" data-task-submissions="">
      <h2 className="sr-only">Submissions</h2>
      {(canSubmit || canResubmit) && (
        <header className="flex flex-wrap items-start justify-between gap-2">
          <p className="m-0 max-w-[62ch] text-[11.5px] leading-snug text-ink-secondary">
            Submission versions are server ordered and immutable after creation.
          </p>
          <div className="flex flex-wrap gap-2">
            {canSubmit && (
              <button
                type="button"
                className={submissionActionButton}
                onClick={() => {
                  setSubmissionError(null);
                  setSubmissionDialogMode("submit");
                }}
              >
                Submit Work
              </button>
            )}
            {canResubmit && (
              <button
                type="button"
                className={submissionActionButton}
                onClick={() => {
                  setSubmissionError(null);
                  setSubmissionDialogMode("resubmit");
                }}
              >
                Resubmit Work
              </button>
            )}
          </div>
        </header>
      )}

      <SubmissionList
        submissions={submissions}
        meta={meta}
        loading={loading}
        error={error}
        canReviewLatest={canReviewTaskSubmission(viewer, task)}
        onRetry={() => void refresh()}
        onPageChange={setPage}
        getSubmitterName={(submission) => {
          if (submission.submittedBy?.name) return submission.submittedBy.name;
          if (task.responsible?.id === submission.submittedById) return task.responsible.name;
          return null;
        }}
        onReview={(submission) => {
          setReviewError(null);
          setReviewSubmission(submission);
        }}
      />

      <TaskRelatedFiles task={task} refreshKey={relatedFilesRefreshKey} />

      <SubmissionFormDialog
        open={Boolean(submissionDialogMode)}
        mode={submissionDialogMode ?? "submit"}
        pending={submissionPending}
        error={submissionError}
        onSubmit={handleSubmit}
        onClose={() => !submissionPending && setSubmissionDialogMode(null)}
      />

      <ReviewDialog
        submission={reviewSubmission}
        pending={reviewPending}
        error={reviewError}
        canAnalyzeAi={canRequestSubmissionAiReview(viewer, task)}
        onSubmit={handleReview}
        onClose={() => !reviewPending && setReviewSubmission(null)}
      />
    </section>
  );
};
