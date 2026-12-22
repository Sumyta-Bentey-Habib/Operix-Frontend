import Link from "next/link";
import type { Submission } from "../../types/submission.types";
import { formatDisplayDate } from "@/utils/date";
import styles from "./SubmissionCard.module.css";

export interface SubmissionCardProps {
  submission: Submission;
  latest: boolean;
  canReview: boolean;
  onReview: (submission: Submission) => void;
  submitterName?: string | null;
}

export const SubmissionCard = ({
  submission,
  latest,
  canReview,
  onReview,
  submitterName,
}: SubmissionCardProps) => (
  <article className={styles.card}>
    <header className={styles.header}>
      <div>
        <h3 className={styles.title}>
          Version {submission.version}
          <span className={styles.meta}> · Revision {submission.editRevision}</span>
          {latest && <span className={styles.badge}>Latest</span>}
        </h3>
        <p className={styles.meta}>Submitted {formatDisplayDate(submission.submittedAt)}</p>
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
        <dd>{submission.attachments?.length ?? 0}</dd>
      </div>
      <div>
        <dt>Created</dt>
        <dd>{formatDisplayDate(submission.createdAt)}</dd>
      </div>
    </dl>
  </article>
);
