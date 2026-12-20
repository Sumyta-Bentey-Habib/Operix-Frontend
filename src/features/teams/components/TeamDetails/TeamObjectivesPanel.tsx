"use client";

import { OperixLoading } from "@/components/ui/OperixLoading";
import type { KpiWorkspace } from "@/features/performance/api/kpi-workspace.api";
import { TeamDetailGlyph } from "./team-detail-glyphs";
import { buildTeamObjectiveRows } from "./team-detail-metrics";
import { TeamDetailPanel } from "./TeamDetailPanel";
import { teamDetailMuted, teamDetailRetry } from "./team-detail-surface";

/**
 * Linked Team objectives from `/kpi/workspace?teamId=`.
 *
 * Read only: titles, completed/eligible counts and progress are the server's
 * own figures. Objectives configured for other Teams or none at all are never
 * replaced with invented sales targets.
 */
export const TeamObjectivesPanel = ({
  workspace,
  loading,
  error,
  onRetry,
}: {
  workspace: KpiWorkspace | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) => {
  const rows = workspace ? buildTeamObjectiveRows(workspace.objectives) : null;

  return (
    <TeamDetailPanel
      glyph="target"
      title="Team Focus & Objectives"
      note="Linked objectives configured for this Team."
      busy={loading}
    >
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-6">
          <OperixLoading variant="inline" message="Loading objectives…" />
        </div>
      ) : error || !rows ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
          <p role="alert" className={`text-center ${teamDetailMuted}`}>
            Objectives are unavailable right now.
          </p>
          <button type="button" className={teamDetailRetry} onClick={onRetry}>
            Retry
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 py-6 text-center">
          <p className="m-0 text-[12.5px] font-semibold text-ink">
            No objectives linked to this Team yet
          </p>
          <p className={teamDetailMuted}>
            Objectives configured in the KPI workspace will appear here.
          </p>
        </div>
      ) : (
        <>
          <ul
            aria-label="Team objectives"
            tabIndex={0}
            className="relative m-0 flex min-h-0 list-none flex-col gap-2 overflow-y-auto p-0 pr-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand @min-[64rem]:max-h-[136px]"
          >
            {rows.map((row) => (
              <li
                key={row.id}
                data-team-objective={row.id}
                className="flex min-w-0 items-start gap-2.5"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-brand text-ink-onbrand"
                >
                  <TeamDetailGlyph kind="check-circle" size={11} strokeWidth={2.4} />
                </span>
                <p className="m-0 min-w-0 flex-1 text-[12px] leading-snug font-medium text-pretty text-ink">
                  {row.title}
                </p>
                <span className="shrink-0 text-[10.5px] leading-snug font-semibold tabular-nums text-ink-secondary">
                  {row.completed}/{row.eligible} · {row.progressLabel}
                </span>
                <span className="sr-only">{row.description}</span>
              </li>
            ))}
          </ul>
          {workspace?.objectivesTruncated && (
            <p className={`m-0 mt-2 shrink-0 ${teamDetailMuted}`}>
              Showing the first {rows.length} objectives.
            </p>
          )}
        </>
      )}
    </TeamDetailPanel>
  );
};
