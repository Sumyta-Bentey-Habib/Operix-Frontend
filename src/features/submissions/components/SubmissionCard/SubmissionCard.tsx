"use client";

import Link from "next/link";
import type { Submission, SubmissionReviewStatus } from "../../types/submission.types";
import { formatDisplayDateTime } from "@/utils/date";
import { SubmissionFileList } from "../SubmissionFileList";
import styles from "./SubmissionCard.module.css";

export interface SubmissionCardProps {
  submission: Submission;
  latest: boolean;
  canReview: boolean;
  onReview: (submission: Submission) => void;
  submitterName?: string | null;
}

const STATUS_LABELS: Record<SubmissionReviewStatus, string> = {
  PENDING_REVIEW: "Awaiting review",
  APPROVED: "Approved",
  REVISION_REQUESTED: "Revision requested",
};

const STATUS_CLASSES: Record<SubmissionReviewStatus, string> = {
  PENDING_REVIEW: "border-brand/25 bg-brand-soft text-brand",
  APPROVED: "border-positive/25 bg-positive/10 text-positive",
  REVISION_REQUESTED: "border-caution/30 bg-caution/10 text-caution",
};

export const SubmissionCard = ({
  submission,
  latest,
  canReview,
  onReview,
  submitterName,
}: SubmissionCardProps) => {
  const attachments = submission.attachments ?? [];
  const reviewStatus = submission.reviewStatus;

  return (
    <article className={styles.card} data-submission-version={submission.version}>
      <header className={styles.header}>
        <div>
          <h3 className={styles.title}>
            Version {submission.version}
            <span className={styles.meta}> · Revision {submission.editRevision}</span>
            {latest && <span className={styles.badge}>Latest</span>}
            <span
              className={`inline-flex h-6 items-center rounded-full border px-2 text-[10px] font-bold uppercase tracking-wide ${
                reviewStatus
                  ? STATUS_CLASSES[reviewStatus]
                  : "border-line bg-subtle text-ink-secondary"
              }`}
              data-submission-status={reviewStatus ?? "UNKNOWN"}
            >
              {reviewStatus ? STATUS_LABELS[reviewStatus] : "Submitted"}
            </span>
          </h3>
          <p className={styles.meta}>
            Submitted {formatDisplayDateTime(submission.submittedAt)}
            {submission.reviewedAt && submission.reviewedBy
              ? ` · Reviewed ${formatDisplayDateTime(submission.reviewedAt)} by ${submission.reviewedBy.name}`
              : ""}
          </p>
        </div>
        <div className={styles.actions}>
          <Link href={`/submissions/${submission.id}`}>View</Link>
          {canReview && (
            <button type="button" onClick={() => onReview(submission)}>
              Review Submission
            </button>
          )}
        </div>
      </header>
      <p className={styles.text}>{submission.submissionText ?? "No submission text provided."}</p>
      <dl className={styles.details}>
        <div>
          <dt>Submitted By</dt>
          <dd>{submitterName ?? submission.submittedBy?.name ?? "Unknown member"}</dd>
        </div>
        <div>
          <dt>Attachments</dt>
          <dd>{attachments.length}</dd>
        </div>
        <div>
          <dt>Created</dt>
          <dd>{formatDisplayDateTime(submission.createdAt)}</dd>
        </div>
      </dl>
      <section
        className="grid gap-2 border-t border-line-subtle pt-3"
        aria-label={`Files for version ${submission.version}`}
      >
        <h4 className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-ink-secondary">
          Attached Files
        </h4>
        <SubmissionFileList
          attachments={attachments}
          submissionVersion={submission.version}
          emptyMessage="No files attached to this Submission version."
        />
      </section>
    </article>
  );
};
