import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import type { PaginationMeta } from "@/types/pagination";
import type { Submission } from "../../types/submission.types";
import { getSubmissionErrorView } from "../submission-errors";
import { SubmissionCard } from "../SubmissionCard";

export interface SubmissionListProps {
  submissions: Submission[];
  meta: PaginationMeta;
  loading: boolean;
  error: unknown;
  canReviewLatest: boolean;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onReview: (submission: Submission) => void;
  getSubmitterName?: (submission: Submission) => string | null;
}

/**
 * Task Detail submission list. The empty state mirrors the approved Task Detail
 * reference while keeping the same server ordering, pagination and review
 * affordances.
 */
export const SubmissionList = ({
  submissions,
  meta,
  loading,
  error,
  canReviewLatest,
  onRetry,
  onPageChange,
  onReview,
  getSubmitterName,
}: SubmissionListProps) => (
  <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
    {loading && <LoadingState message="Loading Submissions..." />}
    {Boolean(error) && !loading && (
      <ErrorState
        title={getSubmissionErrorView(error).title}
        message={getSubmissionErrorView(error).message}
        onRetry={onRetry}
      />
    )}
    {!loading && !error && submissions.length === 0 && (
      <div
        className="flex min-h-[168px] flex-1 flex-col items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-line bg-subtle/40 px-4 py-8 text-center dark:bg-subtle/60"
        data-empty-submissions=""
      >
        <span
          aria-hidden="true"
          className="mb-1 grid size-10 place-items-center rounded-[10px] border border-brand/25 bg-brand-soft text-brand"
        >
          <svg
            viewBox="0 0 24 24"
            width="19"
            height="19"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7L12 2.5Zm0 0V12m8.5-5L12 12 3.5 7" />
          </svg>
        </span>
        <h2 className="m-0 text-[16px] leading-tight font-bold text-ink">No Submissions found</h2>
        <p className="m-0 max-w-[420px] text-[11.5px] leading-relaxed text-ink-secondary italic">
          Submission versions are server ordered and immutable after creation.
        </p>
      </div>
    )}
    {!loading &&
      !error &&
      submissions.map((submission, index) => (
        <SubmissionCard
          key={submission.id}
          submission={submission}
          latest={meta.page === 1 && index === 0}
          canReview={canReviewLatest && meta.page === 1 && index === 0}
          onReview={onReview}
          submitterName={getSubmitterName?.(submission)}
        />
      ))}
    {!loading && !error && submissions.length > 0 && (
      <Pagination meta={meta} onPageChange={onPageChange} disabled={loading} />
    )}
  </div>
);
