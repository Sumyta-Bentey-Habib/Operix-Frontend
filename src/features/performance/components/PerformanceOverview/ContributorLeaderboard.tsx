"use client";

import { useDashboardTopContributors } from "@/features/dashboard/hooks/use-dashboard-top-contributors";
import type { OperixViewer } from "@/types/auth";
import { formatNumber } from "../../utils/performance-format";
import { performancePanel } from "./performance-surface";

const trophy =
  "M7 4h10v4a5 5 0 0 1-10 0V4ZM7 5H4v2a3 3 0 0 0 3 3m10-5h3v2a3 3 0 0 1-3 3m-5 3v5m-4 3h8m-6-3h4";
const team =
  "M16 19v-1.5a3.5 3.5 0 0 0-7 0V19m3.5-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM5 17v-1a3 3 0 0 1 2-2.8";

const medals: Record<number, string> = {
  1: "bg-amber-400 text-stone-950",
  2: "bg-stone-300 text-stone-950",
  3: "bg-orange-700 text-white",
};

function Icon({ path, size }: { path: string; size: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={path} />
    </svg>
  );
}

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();

function Message({ children }: { children: string }) {
  return (
    <div
      role="status"
      className="mx-3 mb-3 grid flex-1 place-content-center justify-items-center gap-2 rounded-lg border border-line-subtle bg-subtle px-4 py-5 text-center text-sm text-pretty text-ink-secondary"
    >
      <span className="text-ink-muted">
        <Icon path={trophy} size={26} />
      </span>
      {children}
    </div>
  );
}

/** Supporting card for the KPI lower workspace: the backend's ranking, unmodified. */
export function ContributorLeaderboard({ viewer }: { viewer: OperixViewer }) {
  const leaders = useDashboardTopContributors(true, viewer.userId);
  const days = leaders.contributors?.window?.days;
  const entries =
    !leaders.error && !leaders.loading && leaders.contributors?.role === viewer.role
      ? leaders.contributors.entries
      : [];

  return (
    <section
      aria-label="Leaderboard"
      className={`${performancePanel} flex flex-col overflow-hidden @min-[68rem]:min-h-[208px]`}
    >
      <header className="flex min-h-[58px] items-start gap-2.5 px-3 py-2.5">
        <span className="mt-0.5 text-ink">
          <Icon path={trophy} size={20} />
        </span>
        <div className="min-w-0">
          <h2 className="text-base leading-tight font-semibold text-balance text-ink">
            Leaderboard
          </h2>
          <p className="mt-0.5 text-xs text-pretty text-ink-secondary">
            {days
              ? `Eligible completed tasks, last ${days} days. Not a KPI score.`
              : "Ranked by eligible completed tasks. Not a KPI score."}
          </p>
        </div>
      </header>
      {leaders.loading ? (
        <Message>Loading contributors…</Message>
      ) : leaders.error ? (
        <Message>Contributor rankings are unavailable.</Message>
      ) : !entries?.length ? (
        <Message>No eligible contributors in this reporting window.</Message>
      ) : (
        <div className="px-2 pb-2">
          <table className="w-full table-fixed border-collapse text-start text-[13px] text-ink">
            <caption className="sr-only">Contributors ranked by eligible completed tasks</caption>
            <thead className="bg-subtle text-xs text-ink-secondary">
              <tr className="[&>th]:h-[34px] [&>th]:px-1.5 [&>th]:font-semibold">
                <th scope="col" className="w-9 rounded-s-md text-center">
                  <span aria-hidden="true">#</span>
                  <span className="sr-only">Rank</span>
                </th>
                <th scope="col" className="text-start">
                  Member
                </th>
                <th scope="col" className="w-[34%] text-start">
                  Team
                </th>
                <th scope="col" className="w-[5.25rem] rounded-e-md text-end">
                  Completed
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {entries.map((entry) => (
                <tr
                  key={entry.memberId}
                  data-contributor-rank={entry.rank}
                  className="hover:bg-hover [&>*]:h-10 [&>*]:px-1.5 [&>*]:py-1"
                >
                  <td className="text-center">
                    <span
                      className={`mx-auto grid size-[22px] place-items-center rounded-full text-xs font-bold tabular-nums ${medals[entry.rank] ?? "text-ink-secondary"}`}
                    >
                      {entry.rank}
                    </span>
                  </td>
                  <th scope="row" className="text-start font-semibold">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="grid size-6 shrink-0 place-items-center rounded-full border border-brand/30 bg-brand/15 text-[10px] text-brand"
                      >
                        {initialsOf(entry.name)}
                      </span>
                      <span className="min-w-0 leading-tight wrap-anywhere">{entry.name}</span>
                    </span>
                  </th>
                  <td>
                    <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] text-ink">
                      <Icon path={team} size={12} />
                      <span className="min-w-0 leading-tight wrap-break-word">
                        {entry.teamName ?? "No Team"}
                      </span>
                    </span>
                  </td>
                  <td className="text-end font-bold tabular-nums text-positive">
                    {formatNumber(entry.completedTasks)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
