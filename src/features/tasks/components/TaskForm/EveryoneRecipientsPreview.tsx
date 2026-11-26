"use client";

import Link from "next/link";
import type { BulkRecipientPreviewResponse } from "../../types/task.types";
import {
  formatBulkRecipientSummary,
  formatBulkReviewerSummary,
  getBulkRecipientGuidance,
} from "../../utils/bulk-recipient-guidance";
import type { BulkRecipientPreviewStatus } from "../../hooks/use-bulk-recipient-preview";
import styles from "./TaskForm.module.css";

export interface EveryoneRecipientsPreviewProps {
  scope: "TEAM" | "GLOBAL";
  teamSelected: boolean;
  status: BulkRecipientPreviewStatus;
  data: BulkRecipientPreviewResponse | null;
  message: string | null;
  onRefresh?: () => void;
}

/**
 * Read-only recipient summary for Everyone mode. It never blocks on a failed
 * check - only a confirmed BLOCKED answer prevents submission; the server
 * revalidates every create anyway.
 */
export const EveryoneRecipientsPreview = ({
  scope,
  teamSelected,
  status,
  data,
  message,
  onRefresh,
}: EveryoneRecipientsPreviewProps) => {
  if (scope === "TEAM" && !teamSelected) {
    return (
      <div className={styles.infoCallout}>
        Select a Team to preview its recipients before creating the batch.
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className={styles.recipientPreview} role="status" aria-live="polite">
        <p className={styles.recipientPreviewTitle}>Checking recipient eligibility…</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div
        className={`${styles.recipientPreview} ${styles.recipientPreviewWarning}`}
        role="status"
        aria-live="polite"
      >
        <p className={styles.recipientPreviewTitle}>Recipient check unavailable</p>
        <p className={styles.recipientPreviewMessage}>
          {message ?? "Recipient eligibility could not be confirmed."} You can still create the
          Task; the server validates recipients again.
        </p>
        {onRefresh ? (
          <button type="button" className={styles.recipientPreviewRetry} onClick={onRefresh}>
            Re-check recipients
          </button>
        ) : null}
      </div>
    );
  }

  if (status !== "ready" || !data) return null;

  const { eligibility } = data;

  if (eligibility.status === "ELIGIBLE") {
    return (
      <div
        id="bulk-recipient-preview"
        className={`${styles.recipientPreview} ${styles.recipientPreviewReady}`}
        role="status"
        aria-live="polite"
      >
        <p className={styles.recipientPreviewTitle}>Recipients ready</p>
        <p className={styles.recipientPreviewMessage}>
          {formatBulkRecipientSummary(eligibility.counts)} will each receive an independent review
          Task.
        </p>
        {data.reviewers.length > 0 ? (
          <p className={styles.recipientPreviewMessage}>
            {formatBulkReviewerSummary(data.reviewers, data.reviewersTruncated)}
          </p>
        ) : null}
      </div>
    );
  }

  const guidance = getBulkRecipientGuidance({
    reason: eligibility.reason ?? "unknown",
    counts: eligibility.counts,
  });

  return (
    <div
      id="bulk-recipient-preview"
      className={`${styles.recipientPreview} ${styles.recipientPreviewBlocked}`}
      role="alert"
    >
      <p className={styles.recipientPreviewTitle}>{guidance.title}</p>
      <p className={styles.recipientPreviewMessage}>{guidance.message}</p>
      <ul className={styles.recipientPreviewLinks}>
        {guidance.links.map((link) => (
          <li key={link.href}>
            <Link className={styles.recipientPreviewLink} href={link.href}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      {onRefresh ? (
        <button type="button" className={styles.recipientPreviewRetry} onClick={onRefresh}>
          Re-check recipients
        </button>
      ) : null}
    </div>
  );
};
