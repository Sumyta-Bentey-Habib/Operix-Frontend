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
  const compactPedestal =
    entry.rank === 1
      ? "@min-[270px]/podium:min-[1280px]:[@media(max-height:1000px)]:min-h-24"
      : entry.rank === 2
        ? "@min-[270px]/podium:min-[1280px]:[@media(max-height:1000px)]:min-h-19"
        : "@min-[270px]/podium:min-[1280px]:[@media(max-height:1000px)]:min-h-16";
  const tone = PODIUM_TONE[entry.rank] ?? PODIUM_TONE[3];
  const isFirst = entry.rank === 1;
  const stripe = isFirst ? "text-violet-600" : entry.rank === 2 ? "text-teal-600" : "text-pink-600";
  // On the podium each monogram takes its pedestal's hue, as the portraits do in the design.
  const disc = isFirst
    ? "@min-[270px]/podium:border-violet-400/60 @min-[270px]/podium:bg-violet-800 @min-[270px]/podium:text-white"
    : entry.rank === 2
      ? "@min-[270px]/podium:border-teal-400/50 @min-[270px]/podium:bg-teal-900 @min-[270px]/podium:text-white"
      : "@min-[270px]/podium:border-pink-400/50 @min-[270px]/podium:bg-pink-900 @min-[270px]/podium:text-white";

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
      className={`flex min-w-0 items-center gap-3 rounded-xl border border-line bg-subtle p-3 transition-colors hover:border-line-strong motion-reduce:transition-none @min-[270px]/podium:w-full @min-[270px]/podium:flex-col @min-[270px]/podium:items-stretch @min-[270px]/podium:justify-end @min-[270px]/podium:gap-[9px] @min-[270px]/podium:border-0 @min-[270px]/podium:bg-transparent @min-[270px]/podium:p-0 ${placement}`}
    >
      <span
        aria-hidden="true"
        className={`grid size-11 shrink-0 place-items-center rounded-full border text-[0.8rem] font-extrabold tracking-[0.02em] ${
          isFirst
            ? "border-brand/50 bg-brand-muted text-ink"
            : "border-line bg-hover text-ink-secondary"
        } @min-[270px]/podium:size-[52px] @min-[270px]/podium:self-center @min-[270px]/podium:min-[1280px]:[@media(max-height:1000px)]:size-10 ${disc}`}
      >
        {getMemberInitials(entry.name)}
      </span>

      <div className="min-w-0 flex-1 @min-[270px]/podium:w-full @min-[270px]/podium:flex-none @min-[270px]/podium:text-center">
        <p
          data-contributor-name=""
          className="m-0 text-[0.9rem] leading-tight font-semibold break-words text-ink"
        >
          {entry.name}
        </p>
        {entry.teamName ? (
          <p
            className="m-0 mt-0.5 truncate text-[0.7rem] font-medium text-ink-muted @min-[270px]/podium:sr-only"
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
        className={`relative isolate flex shrink-0 flex-col items-center justify-center gap-0.5 overflow-hidden @min-[270px]/podium:w-full @min-[270px]/podium:flex-row @min-[270px]/podium:flex-wrap @min-[270px]/podium:content-end @min-[270px]/podium:justify-center @min-[270px]/podium:items-baseline @min-[270px]/podium:gap-x-1 @min-[270px]/podium:gap-y-1.5 @min-[270px]/podium:rounded-t-[9px] @min-[270px]/podium:px-0.5 @min-[270px]/podium:pb-2 ${tone} ${pedestalHeight} ${compactPedestal}`}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-0 -z-10 hidden [background-image:repeating-linear-gradient(135deg,currentColor_0_3px,transparent_3px_7px)] [mask-image:linear-gradient(black,transparent_82%)] @min-[270px]/podium:block ${stripe}`}
        />
        <span
          className={`rounded-full px-1.5 py-px text-[0.58rem] font-extrabold tracking-[0.08em] uppercase @min-[270px]/podium:basis-full @min-[270px]/podium:bg-transparent! @min-[270px]/podium:text-center @min-[270px]/podium:text-[1.35rem] @min-[270px]/podium:leading-7 @min-[270px]/podium:font-bold @min-[270px]/podium:tracking-normal @min-[270px]/podium:text-ink! @min-[270px]/podium:normal-case ${
            isFirst ? "bg-brand text-ink-inverse" : "bg-hover text-ink-secondary"
          }`}
        >
          {formatRankOrdinal(entry.rank)}
        </span>
        <strong
          data-contributor-count=""
          className="text-[1.4rem] leading-none font-extrabold tabular-nums text-ink @min-[270px]/podium:text-[0.94rem] @min-[270px]/podium:font-bold"
        >
          {entry.completedTasks}
        </strong>
        <span className="text-[0.6rem] font-semibold tracking-[0.05em] text-ink-secondary uppercase @min-[270px]/podium:text-[0.72rem] @min-[270px]/podium:leading-none @min-[270px]/podium:tracking-normal @min-[270px]/podium:normal-case">
          {DASHBOARD_STRINGS.topContributors.completedUnit}
        </span>
      </div>
    </li>
  );
};
