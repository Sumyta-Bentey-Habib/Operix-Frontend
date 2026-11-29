import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import type { DashboardTopContributorEntry } from "../../types/dashboard.types";
import {
  formatRankOrdinal,
  getMemberInitials,
  isInactiveContributor,
  PODIUM_PEDESTAL,
  PODIUM_PLACEMENT,
  PODIUM_TONE,
} from "./top-contributors.helpers";

/**
 * One ranked contributor (UI-D05-C3-B3).
 *
 * The same markup renders the narrow ranked row and the wide podium place: the
 * container query only switches the axis, the pedestal styling and the grid
 * column, so rank 1 is never duplicated into a second copy of the DOM. A list
 * keeps DOM order 1-2-3 and stays readable when the podium is too narrow.
 */
export const TopContributorRow = ({ entry }: { entry: DashboardTopContributorEntry }) => {
  const inactive = isInactiveContributor(entry.status);
  const placement = PODIUM_PLACEMENT[entry.rank] ?? "";
  const pedestalHeight = PODIUM_PEDESTAL[entry.rank] ?? "";
  const tone = PODIUM_TONE[entry.rank] ?? PODIUM_TONE[3];
  const isFirst = entry.rank === 1;

  const accessibleName = [
    `${formatRankOrdinal(entry.rank)} place`,
    entry.name,
    inactive ? DASHBOARD_STRINGS.topContributors.inactive : null,
    `${entry.completedTasks} ${DASHBOARD_STRINGS.units.tasks} ${DASHBOARD_STRINGS.topContributors.completedUnit}`,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <li
      data-top-contributor-entry=""
      data-rank={entry.rank}
      data-contributor-status={entry.status}
      aria-label={accessibleName}
      className={`flex min-w-0 items-center gap-3 rounded-xl border border-line bg-subtle p-3 transition-colors hover:border-line-strong motion-reduce:transition-none @min-[360px]/podium:w-full @min-[360px]/podium:flex-col @min-[360px]/podium:items-stretch @min-[360px]/podium:justify-end @min-[360px]/podium:gap-2 @min-[360px]/podium:border-0 @min-[360px]/podium:bg-transparent @min-[360px]/podium:p-0 ${placement}`}
    >
      <span
        aria-hidden="true"
        className={`grid size-11 shrink-0 place-items-center rounded-full border text-[0.8rem] font-extrabold tracking-[0.02em] ${
          isFirst
            ? "border-brand/50 bg-brand-muted text-ink"
            : "border-line bg-hover text-ink-secondary"
        } @min-[360px]/podium:size-12 @min-[360px]/podium:self-center`}
      >
        {getMemberInitials(entry.name)}
      </span>

      <div className="min-w-0 flex-1 @min-[360px]/podium:w-full @min-[360px]/podium:flex-none @min-[360px]/podium:text-center">
        <p
          data-contributor-name=""
          className="m-0 text-[0.85rem] leading-tight font-bold break-words text-ink"
        >
          {entry.name}
        </p>
        {entry.teamName ? (
          <p
            className="m-0 mt-0.5 truncate text-[0.7rem] font-medium text-ink-muted"
            title={entry.teamName}
          >
            {entry.teamName}
          </p>
        ) : null}
        {inactive ? (
          <span
            data-contributor-inactive=""
            className="mt-1 inline-flex rounded-full border border-line px-1.5 py-px text-[0.58rem] font-bold tracking-[0.06em] text-ink-muted uppercase"
          >
            {DASHBOARD_STRINGS.topContributors.inactive}
          </span>
        ) : null}
      </div>

      <div
        data-contributor-pedestal=""
        className={`flex shrink-0 flex-col items-center justify-center gap-0.5 @min-[360px]/podium:w-full @min-[360px]/podium:rounded-xl @min-[360px]/podium:border @min-[360px]/podium:px-2 @min-[360px]/podium:py-2.5 ${tone} ${pedestalHeight}`}
      >
        <span
          className={`rounded-full px-1.5 py-px text-[0.58rem] font-extrabold tracking-[0.08em] uppercase ${
            isFirst ? "bg-brand text-ink-inverse" : "bg-hover text-ink-secondary"
          }`}
        >
          {formatRankOrdinal(entry.rank)}
        </span>
        <strong
          data-contributor-count=""
          className="text-[1.4rem] leading-none font-extrabold tabular-nums text-ink @min-[360px]/podium:text-[1.7rem]"
        >
          {entry.completedTasks}
        </strong>
        <span className="text-[0.6rem] font-semibold tracking-[0.05em] text-ink-secondary uppercase">
          {DASHBOARD_STRINGS.topContributors.completedUnit}
        </span>
      </div>
    </li>
  );
};
