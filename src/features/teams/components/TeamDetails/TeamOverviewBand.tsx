"use client";

import type { TeamPerformanceResponse } from "@/features/performance/types/performance.types";
import { formatDisplayDate } from "@/utils/date";
import type { Team } from "../../types/team.types";
import { TeamDetailGlyph } from "./team-detail-glyphs";
import { buildPlaceholderSummaryCards, buildTeamSummaryCards } from "./team-detail-metrics";
import {
  teamDetailMuted,
  teamDetailRetry,
  teamDetailToneCard,
  teamDetailToneWell,
} from "./team-detail-surface";

/**
 * Overview band: real Team identity on the left and the four all-time task
 * summary cards on the right. While the performance snapshot loads or fails the
 * cards keep their structure and print absence markers instead of zeros.
 */
export const TeamOverviewBand = ({
  team,
  data,
  state,
  onRetry,
}: {
  team: Team;
  data: TeamPerformanceResponse | null;
  state: "loading" | "ready" | "error";
  onRetry: () => void;
}) => {
  const cards =
    data && state === "ready"
      ? buildTeamSummaryCards(data.performance, data.workload)
      : buildPlaceholderSummaryCards();
  const adminName = data?.team.adminName ?? null;
  const memberCount = data?.team.memberCount ?? null;
  const activeMemberCount = data?.team.activeMemberCount ?? null;

  const metaLine =
    state === "ready" && data
      ? `${memberCount} ${memberCount === 1 ? "member" : "members"} · ${activeMemberCount} active · Created ${formatDisplayDate(team.createdAt)}`
      : state === "loading"
        ? "Loading Team summary…"
        : "Team summary unavailable right now.";

  return (
    <section
      id="team-overview"
      aria-label="Team overview"
      className="grid min-w-0 scroll-mt-4 grid-cols-1 gap-2.5 @min-[60rem]:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]"
      data-team-overview=""
    >
      <div className="relative flex min-h-[104px] min-w-0 items-center gap-3.5 overflow-hidden rounded-[14px] border border-brand/25 bg-linear-to-r from-brand-soft via-elevated to-elevated px-4 py-3.5 dark:border-brand/30 dark:from-[#2a0c11] dark:via-[#120708] dark:to-elevated">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[58%] bg-[radial-gradient(ellipse_at_82%_50%,rgba(239,68,68,0.34),transparent_64%)] opacity-45 dark:opacity-100"
        />
        <span
          aria-hidden="true"
          className="relative grid size-[54px] shrink-0 place-items-center rounded-[14px] border border-brand/35 bg-brand-soft text-brand dark:bg-linear-to-br dark:from-brand/40 dark:to-[#2a1316]"
        >
          <TeamDetailGlyph kind="people" size={24} />
        </span>
        <div className="relative min-w-0">
          <h2 className="m-0 truncate text-[1.2rem] leading-tight font-bold text-ink">
            {team.name}
          </h2>
          <p className="m-0 mt-1 text-[12px] leading-snug text-pretty text-ink-secondary">
            {state === "ready" && data
              ? `Team Admin ${adminName ?? "not assigned"} · ${metaLine}`
              : metaLine}
          </p>
          {state === "error" && (
            <button type="button" className={`${teamDetailRetry} mt-2`} onClick={onRetry}>
              Retry summary
            </button>
          )}
        </div>
      </div>

      <dl
        aria-label="Team task summary"
        className="grid min-w-0 grid-cols-2 gap-2.5 @min-[48rem]:grid-cols-4"
        aria-busy={state === "loading" || undefined}
      >
        {cards.map((card) => (
          <div
            key={card.key}
            data-team-metric={card.key}
            className={`flex min-h-[104px] min-w-0 flex-col justify-center gap-1.5 rounded-[14px] border bg-elevated px-3.5 py-3 dark:bg-linear-to-b dark:from-subtle dark:to-elevated ${teamDetailToneCard[card.tone]}`}
          >
            <span
              aria-hidden="true"
              className={`grid size-8 shrink-0 place-items-center rounded-[9px] border ${teamDetailToneWell[card.tone]}`}
            >
              <TeamDetailGlyph kind={card.glyph} size={16} />
            </span>
            <dt className="order-2 truncate text-[11.5px] leading-tight font-medium text-ink-secondary">
              {card.label}
            </dt>
            <dd className="order-1 m-0 text-[1.55rem] leading-none font-bold tabular-nums text-ink">
              {card.value}
            </dd>
            <span className="sr-only">{card.description}</span>
          </div>
        ))}
      </dl>

      {state === "error" && (
        <p role="alert" className={`${teamDetailMuted} @min-[60rem]:col-span-2`}>
          Task metrics are unavailable right now.
        </p>
      )}
    </section>
  );
};
