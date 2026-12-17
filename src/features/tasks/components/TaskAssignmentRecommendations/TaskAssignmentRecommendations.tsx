import { SparklesIcon } from "@/components/icons";
import type { TaskAssignmentRecommendationResponse } from "../../types/task.types";

interface TaskAssignmentRecommendationsProps {
  result: TaskAssignmentRecommendationResponse | null;
  loading: boolean;
  error: string | null;
  selectedMemberId: string;
  onGenerate: () => void;
  onClear: () => void;
  onSelect: (member: {
    id: string;
    name: string;
    designation?: string | null;
    teamName?: string | null;
  }) => void;
}

const formatPercent = (value: number | null) => (value === null ? "Not available" : `${value}%`);

const panel =
  "relative flex shrink-0 flex-col gap-3 overflow-hidden rounded-[12px] border border-brand/30 border-l-2 border-l-brand bg-subtle px-4 py-3 dark:bg-linear-to-r dark:from-subtle dark:to-elevated";
const action =
  "inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2.5 rounded-[11px] border border-brand/65 bg-brand/10 px-3 py-2 text-center text-[11.5px] leading-[1.25] font-bold text-ink transition-colors hover:border-brand hover:bg-brand/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-60 sm:w-[172px]";
const quietBox =
  "flex flex-col gap-1.5 rounded-[10px] border border-line-subtle bg-elevated px-3 py-2.5 text-[11px] leading-snug text-ink-secondary";
const metricBox = "flex min-w-0 flex-col gap-0.5 rounded-[7px] bg-subtle px-2 py-1.5";
const metricLabel = "text-[9px] leading-tight font-medium text-ink-muted";
const metricValue = "m-0 text-[11px] leading-tight font-semibold text-ink";

/**
 * Advisory only: generating never assigns, selecting a recommendation only
 * fills the form. Manual selection stays available after any error.
 */
export const TaskAssignmentRecommendations = ({
  result,
  loading,
  error,
  selectedMemberId,
  onGenerate,
  onClear,
  onSelect,
}: TaskAssignmentRecommendationsProps) => (
  <section className={panel} aria-labelledby="assignment-ai-title">
    <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="m-0 text-[9.5px] leading-none font-bold tracking-[0.14em] text-brand uppercase">
          Decision support
        </p>
        <h3
          id="assignment-ai-title"
          className="m-0 mt-1.5 text-[15px] leading-tight font-bold text-ink"
        >
          AI Assignment Recommendations
        </h3>
        <p className="m-0 mt-1 text-[11px] leading-snug text-ink-secondary">
          Compare advisory recommendations with the complete Member list below.
        </p>
      </div>
      <button type="button" onClick={onGenerate} disabled={loading} className={action}>
        <SparklesIcon size={18} className="shrink-0 text-brand" />
        <span>
          {loading ? "Generating..." : result ? "Generate Again" : "Generate Recommendations"}
        </span>
      </button>
    </div>

    {loading && (
      <p
        className="m-0 rounded-[8px] border border-line-subtle bg-elevated px-3 py-2 text-[11px] leading-snug text-ink-secondary"
        role="status"
      >
        Reviewing current Operix metrics...
      </p>
    )}
    {error && (
      <p
        className="m-0 rounded-[8px] border border-critical/30 bg-critical/10 px-3 py-2 text-[11px] leading-snug font-semibold text-critical"
        role="alert"
      >
        {error}
      </p>
    )}

    {result && (
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className={quietBox}>
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-semibold text-ink">
              {result.decision === "RECOMMEND"
                ? "Recommendation ready"
                : "Manual selection advised"}
            </span>
            <span className="inline-flex h-5 items-center rounded-full border border-line bg-field px-2 text-[9.5px] leading-none font-semibold text-ink-secondary">
              {result.confidence} confidence
            </span>
          </div>
          <p className="m-0">{result.summary}</p>
        </div>

        {result.recommendations.length > 0 && (
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {result.recommendations.map((recommendation) => {
              const selected = recommendation.member.id === selectedMemberId;
              return (
                <li
                  key={recommendation.member.id}
                  className="flex min-w-0 flex-col gap-2 rounded-[10px] border border-line-subtle bg-elevated p-2.5"
                >
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="grid size-8 shrink-0 place-items-center rounded-[8px] border border-brand/25 bg-brand-soft text-[10.5px] font-bold text-brand">
                        #{recommendation.rank}
                      </span>
                      <div className="min-w-0">
                        <strong className="block truncate text-[12px] leading-snug text-ink">
                          {recommendation.member.name}
                        </strong>
                        <p className="m-0 truncate text-[10.5px] leading-snug text-ink-secondary">
                          {[recommendation.member.designation, recommendation.member.teamName]
                            .filter(Boolean)
                            .join(" · ") || "Member"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <dl className="m-0 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                    <div className={metricBox}>
                      <dt className={metricLabel}>Active</dt>
                      <dd className={metricValue}>{recommendation.metrics.activeTasks}</dd>
                    </div>
                    <div className={metricBox}>
                      <dt className={metricLabel}>Overdue</dt>
                      <dd className={metricValue}>{recommendation.metrics.overdueTasks}</dd>
                    </div>
                    <div className={metricBox}>
                      <dt className={metricLabel}>Completion</dt>
                      <dd className={metricValue}>
                        {formatPercent(recommendation.metrics.completionRate)}
                      </dd>
                    </div>
                    <div className={metricBox}>
                      <dt className={metricLabel}>On time</dt>
                      <dd className={metricValue}>
                        {formatPercent(recommendation.metrics.onTimeRate)}
                      </dd>
                    </div>
                    <div className={metricBox}>
                      <dt className={metricLabel}>Relevant Tasks</dt>
                      <dd className={metricValue}>
                        {recommendation.metrics.relevantCategoryCompletedTasks ?? "Not available"}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-col gap-0.5">
                    <strong className="text-[10.5px] font-semibold text-ink">Why suggested</strong>
                    <p className="m-0 text-[11px] leading-snug text-ink-secondary">
                      {recommendation.rationale}
                    </p>
                  </div>

                  {recommendation.strengths.length > 0 && (
                    <div className="flex flex-col gap-0.5">
                      <strong className="text-[10.5px] font-semibold text-ink">Strengths</strong>
                      <ul className="m-0 flex list-disc flex-col gap-0.5 pl-4 text-[11px] leading-snug text-ink-secondary">
                        {recommendation.strengths.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {recommendation.cautions.length > 0 && (
                    <div className="flex flex-col gap-0.5">
                      <strong className="text-[10.5px] font-semibold text-ink">Cautions</strong>
                      <ul className="m-0 flex list-disc flex-col gap-0.5 pl-4 text-[11px] leading-snug text-ink-secondary">
                        {recommendation.cautions.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <button
                    type="button"
                    className={`inline-flex h-8 items-center justify-center self-start rounded-[8px] border px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
                      selected
                        ? "border-brand bg-brand text-ink-onbrand"
                        : "border-line bg-subtle text-ink hover:border-line-strong hover:bg-hover"
                    }`}
                    aria-pressed={selected}
                    aria-label={
                      selected
                        ? `Selected: ${recommendation.member.name}. Clear selection`
                        : `Select Member: ${recommendation.member.name}`
                    }
                    onClick={() => (selected ? onClear() : onSelect(recommendation.member))}
                  >
                    {selected ? "Selected" : "Select Member"}
                  </button>
                </li>
              );
            })}
          </ol>
        )}

        <div className={quietBox}>
          <strong className="text-ink">Limitations</strong>
          <ul className="m-0 flex list-disc flex-col gap-0.5 pl-4">
            {result.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    )}
  </section>
);
