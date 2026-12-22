"use client";

import Link from "next/link";
import type { BulkRecipientPreviewResponse } from "../../types/task.types";
import {
  formatBulkRecipientSummary,
  formatBulkReviewerSummary,
  getBulkRecipientGuidance,
} from "../../utils/bulk-recipient-guidance";
import type { BulkRecipientPreviewStatus } from "../../hooks/use-bulk-recipient-preview";

export interface EveryoneRecipientsPreviewProps {
  scope: "TEAM" | "GLOBAL";
  teamSelected: boolean;
  status: BulkRecipientPreviewStatus;
  data: BulkRecipientPreviewResponse | null;
  message: string | null;
  onRefresh?: () => void;
}

const SHELL = "rounded-[10px] border px-3 py-2.5 text-[11.5px] leading-snug";
const TITLE = "font-semibold text-ink";
const BODY = "mt-0.5 text-ink-secondary";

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
      <div className={`${SHELL} border-line bg-field/60 text-ink-secondary`}>
        Select a Team to preview its recipients before creating the batch.
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className={`${SHELL} border-line bg-field/60`} role="status" aria-live="polite">
        <p className={TITLE}>Checking recipient eligibility…</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className={`${SHELL} border-caution/40 bg-caution/10`} role="status" aria-live="polite">
        <p className={TITLE}>Recipient check unavailable</p>
        <p className={BODY}>
          {message ?? "Recipient eligibility could not be confirmed."} You can still create the
          Task; the server validates recipients again.
        </p>
        {onRefresh ? (
          <button
            type="button"
            className="mt-1 font-semibold text-brand underline-offset-2 hover:underline"
            onClick={onRefresh}
          >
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
        className={`${SHELL} border-positive/35 bg-positive/10`}
        role="status"
        aria-live="polite"
      >
        <p className={TITLE}>Recipients ready</p>
        <p className={BODY}>
          {formatBulkRecipientSummary(eligibility.counts)} will each receive an independent review
          Task.
        </p>
        {data.recipients && data.recipients.length > 0 ? (
          <p className={BODY}>
            Recipients:{" "}
            {data.recipients
              .slice(0, 6)
              .map((person) => `${person.name} (${person.role === "ADMIN" ? "Admin" : "Member"})`)
              .join(", ")}
            {data.recipients.length > 6 ? ` and ${data.recipients.length - 6} more` : ""}
            {data.recipientsTruncated ? " (some recipients are not shown)" : ""}.
          </p>
        ) : null}
        {data.reviewers.length > 0 ? (
          <p className={BODY}>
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
      className={`${SHELL} border-critical/40 bg-critical/10`}
      role="alert"
    >
      <p className={TITLE}>{guidance.title}</p>
      <p className={BODY}>{guidance.message}</p>
      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
        {guidance.links.map((link) => (
          <li key={link.href}>
            <Link
              className="font-semibold text-brand underline-offset-2 hover:underline"
              href={link.href}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      {onRefresh ? (
        <button
          type="button"
          className="mt-1 font-semibold text-brand underline-offset-2 hover:underline"
          onClick={onRefresh}
        >
          Re-check recipients
        </button>
      ) : null}
    </div>
  );
};
