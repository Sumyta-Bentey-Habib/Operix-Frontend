import type {
  DashboardTopContributorContribution,
  DashboardTopContributorEntry,
} from "../../types/dashboard.types";

/** The backend ranks at most three contributors; the podium has three places. */
export const TOP_CONTRIBUTOR_LIMIT = 3;

const RANK_ORDINALS: Record<number, string> = { 1: "1st", 2: "2nd", 3: "3rd" };

export const formatRankOrdinal = (rank: number): string => RANK_ORDINALS[rank] ?? `${rank}th`;

/**
 * Initials stand in for a portrait. The API returns no `avatarUrl`, so drawing a
 * face would mean inventing one; a name-derived monogram is honest and stable.
 */
export const getMemberInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * A contribution earned in the window is real even when the account is no longer
 * active, so the row is kept and its status is stated rather than the member
 * being dropped from the ranking.
 */
export const isInactiveContributor = (status: string): boolean => status !== "ACTIVE";

/**
 * Visual placement of the literal 2-1-3 podium.
 *
 * The list keeps DOM order 1-2-3 so assistive technology reads a plain ranking;
 * only the grid cell moves, which is why no duplicate markup is needed.
 *
 * The row is pinned explicitly. With column-only placement the grid's sparse
 * auto-placement cursor has already advanced past column 1 when rank 2 arrives,
 * so it wraps to a second row and the three places stop sharing one baseline.
 */
export const PODIUM_PLACEMENT: Record<number, string> = {
  1: "@min-[270px]/podium:col-start-2 @min-[270px]/podium:row-start-1",
  2: "@min-[270px]/podium:col-start-1 @min-[270px]/podium:row-start-1",
  3: "@min-[270px]/podium:col-start-3 @min-[270px]/podium:row-start-1",
};

/**
 * Pedestal height carries the rank, not the task count.
 *
 * The third place sits at its content floor (~84px), so the second place is set
 * well above it: 128 / 100 / 84 measured, which keeps the stepped silhouette even
 * though the number itself is only a caption.
 */
export const PODIUM_PEDESTAL: Record<number, string> = {
  1: "@min-[270px]/podium:min-h-[8rem]",
  2: "@min-[270px]/podium:min-h-[6.25rem]",
  3: "@min-[270px]/podium:min-h-[5rem]",
};

/** Medal treatment: only first place takes the brand accent. */
export const PODIUM_TONE: Record<number, string> = {
  1: "border-brand/45 bg-brand-muted @min-[270px]/podium:bg-transparent",
  2: "border-line bg-subtle @min-[270px]/podium:bg-transparent",
  3: "border-line bg-subtle @min-[270px]/podium:bg-transparent",
};

/**
 * DOM order must be 1-2-3. The backend already sorts, but the list is rebuilt in
 * rank order so a malformed payload cannot produce a 2,1,3 reading order.
 */
export const resolvePodiumEntries = (
  entries: DashboardTopContributorEntry[],
): DashboardTopContributorEntry[] =>
  [...entries].sort((left, right) => left.rank - right.rank).slice(0, TOP_CONTRIBUTOR_LIMIT);

export const countCompleted = (contribution: DashboardTopContributorContribution): number =>
  contribution.completedTasks;
