import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import type { UserRole } from "@/types/auth";
import type { DashboardTopContributorContribution } from "../../types/dashboard.types";
import { mapDashboardError } from "../../utils/dashboard-errors";
import type { DashboardTopContributorsState } from "../../hooks/use-dashboard-top-contributors";
import { TopContributorRow } from "./TopContributorRow";
import { resolvePodiumEntries } from "./top-contributors.helpers";

const TopContributorsIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M7 4h10v4a5 5 0 0 1-10 0V4z" />
    <path d="M7 5H5v2a3 3 0 0 0 3 3" />
    <path d="M17 5h2v2a3 3 0 0 1-3 3" />
    <path d="M12 13v4" />
    <path d="M9 21h6" />
    <path d="M10 17h4l.5 4h-5l.5-4z" />
  </svg>
);

const SELF_METRICS: { key: keyof DashboardTopContributorContribution; label: string }[] = [
  { key: "completedTasks", label: DASHBOARD_STRINGS.topContributors.completedTasks },
  { key: "onTimeCompletedTasks", label: DASHBOARD_STRINGS.topContributors.onTimeCompleted },
  { key: "completedWithDeadline", label: DASHBOARD_STRINGS.topContributors.completedWithDeadline },
  { key: "revisionsRequested", label: DASHBOARD_STRINGS.topContributors.revisionsRequested },
];

/**
 * Top Contributors panel (UI-D05-C3-B3).
 *
 * Three states are deliberately distinct:
 * - a failed request says so and offers its own retry, and never renders as an
 *   empty podium, so "unavailable" cannot be mistaken for "nobody contributed";
 * - an empty `entries` array with a non-SELF scope is a measured zero: it states
 *   that no member completed a task in the window and adds no placeholder member;
 * - a MEMBER payload has no rank and no other member, so it renders the personal
 *   contribution instead of a one-person ranking.
 *
 * Every visible number is a backend count. There is no percentage, score or
 * composite anywhere in this panel.
 */
export const TopContributorsPanel = ({
  state,
  role,
}: {
  state: DashboardTopContributorsState;
  /** Known before the request resolves, so a MEMBER never sees the ranking title. */
  role?: UserRole;
}) => {
  const { contributors, loading, error, refresh } = state;
  const isSelf = role === "MEMBER" || contributors?.scope === "SELF";
  const days = contributors?.window.days ?? 30;

  const title = isSelf
    ? DASHBOARD_STRINGS.topContributors.selfTitle
    : DASHBOARD_STRINGS.topContributors.title;
  const subtitle = isSelf
    ? DASHBOARD_STRINGS.topContributors.selfSubtitle(days)
    : DASHBOARD_STRINGS.topContributors.subtitle(days);

  const entries = contributors && !isSelf ? resolvePodiumEntries(contributors.entries) : [];
  const eligible = contributors?.eligibleMemberCount ?? 0;

  const renderBody = () => {
    if (loading) {
      return (
        <div
          data-top-contributors-loading=""
          className="flex w-full flex-col gap-2"
          aria-busy="true"
        >
          <span className="sr-only">
            {isSelf
              ? DASHBOARD_STRINGS.topContributors.loadingSelf
              : DASHBOARD_STRINGS.topContributors.loading}
          </span>
          {[0, 1, 2].map((row) => (
            <span
              key={row}
              aria-hidden="true"
              className="block h-14 animate-pulse rounded-xl border border-line bg-subtle motion-reduce:animate-none"
            />
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div
          data-top-contributors-error=""
          className="flex w-full flex-col items-start gap-2 rounded-xl border border-line bg-subtle px-3 py-3"
        >
          <p className="m-0 text-[0.8rem] leading-[1.45] font-semibold text-ink-secondary">
            {mapDashboardError(
              error,
              isSelf
                ? DASHBOARD_STRINGS.topContributors.unavailableSelf
                : DASHBOARD_STRINGS.topContributors.unavailable,
            )}
          </p>
          <button
            type="button"
            data-top-contributors-retry=""
            onClick={() => void refresh()}
            className="rounded-lg border border-line bg-elevated px-3 py-1 text-[0.78rem] font-bold text-ink transition-colors hover:bg-hover hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none"
          >
            {DASHBOARD_STRINGS.topContributors.retry}
          </button>
        </div>
      );
    }

    if (isSelf) {
      const self = contributors?.self;
      if (!self) {
        return (
          <p className="m-0 rounded-xl border border-line bg-subtle px-3 py-3 text-[0.8rem] leading-[1.45] font-semibold text-ink-secondary">
            {DASHBOARD_STRINGS.topContributors.selfEmpty}
          </p>
        );
      }

      return (
        <div data-top-contributor-self="" className="flex w-full flex-col gap-2">
          <ul role="list" className="m-0 grid list-none grid-cols-2 gap-2 p-0">
            {SELF_METRICS.map((metric) => (
              <li
                key={metric.key}
                data-contributor-self-metric={metric.key}
                className="flex flex-col gap-0.5 rounded-xl border border-line bg-subtle px-3 py-2"
              >
                <span className="text-[0.62rem] font-bold tracking-[0.05em] text-ink-muted uppercase">
                  {metric.label}
                </span>
                <strong className="text-[1.15rem] leading-none font-extrabold tabular-nums text-ink">
                  {self[metric.key]}
                </strong>
              </li>
            ))}
          </ul>
          {self.completedTasks === 0 ? (
            <p className="m-0 rounded-xl border border-line bg-subtle px-3 py-2 text-[0.76rem] leading-[1.4] font-semibold text-ink-secondary">
              {DASHBOARD_STRINGS.topContributors.selfEmpty}
            </p>
          ) : null}
        </div>
      );
    }

    if (entries.length === 0) {
      /*
       * UI-D05-VP5-B: a measured zero is a real answer, so the panel spends its
       * share of the row on a composed empty state instead of a small note at the
       * top of a tall card. It stays truthful: no placeholder member, no rank, no
       * avatar, no count. The shield/trophy glyph is decorative and the copy is the
       * same sentence the panel always used.
       */
      return (
        <div
          data-top-contributors-empty=""
          className="flex w-full flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-line bg-subtle px-4 py-6 text-center"
        >
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center rounded-full border border-line bg-elevated text-ink-muted shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] [&_svg]:size-6"
          >
            <TopContributorsIcon />
          </span>
          <div className="flex max-w-[34ch] flex-col gap-1">
            <p className="m-0 text-[0.95rem] leading-snug font-bold text-ink">
              {DASHBOARD_STRINGS.topContributors.emptyTitle}
            </p>
            <p className="m-0 text-[0.78rem] leading-[1.5] font-medium text-ink-secondary">
              {DASHBOARD_STRINGS.topContributors.emptyMessage}
            </p>
          </div>
        </div>
      );
    }

    return (
      <ol
        role="list"
        aria-label={DASHBOARD_STRINGS.topContributors.ariaLabel}
        className="m-0 grid list-none grid-cols-1 gap-3 p-0 @min-[270px]/podium:mx-auto @min-[270px]/podium:mt-auto @min-[270px]/podium:-mb-2.5 @min-[270px]/podium:w-full @min-[270px]/podium:max-w-[290px] @min-[270px]/podium:grid-cols-3 @min-[270px]/podium:items-stretch @min-[270px]/podium:gap-2.5"
      >
        {entries.map((entry) => (
          <TopContributorRow key={entry.memberId} entry={entry} />
        ))}
      </ol>
    );
  };

  return (
    <div
      data-top-contributors=""
      data-top-contributors-scope={contributors?.scope ?? (loading ? "LOADING" : "UNKNOWN")}
      className="flex min-w-0 flex-col gap-3 overflow-hidden rounded-[16px] border border-line bg-linear-to-br from-elevated to-subtle p-[18px] shadow-[var(--card-shadow)] transition-[border-color,box-shadow] duration-200 hover:border-line-strong motion-reduce:transition-none max-[768px]:p-4 dark:border-[#39383b] dark:from-[#1b1b1d] dark:to-[#111113]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {/* UI-D05-VP5-E1-R1: bare glyph beside the heading, as in the owner
              reference (no plate, no tint, no glow); it inherits `text-ink`. */}
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center text-ink"
          >
            <TopContributorsIcon />
          </span>
          <div className="min-w-0">
            <h3 className="m-0 text-[1.08rem] leading-snug font-bold tracking-[-0.01em] text-ink">
              {title}
            </h3>
            <p
              className={
                isSelf ? "mt-0.5 text-[0.8rem] leading-[1.4] text-ink-secondary" : "sr-only"
              }
            >
              {subtitle}
            </p>
          </div>
        </div>
        {!isSelf && !loading && contributors ? (
          <span data-top-contributors-eligible="" className="sr-only">
            {DASHBOARD_STRINGS.topContributors.eligible(eligible)}
          </span>
        ) : null}
      </div>

      {/*
       * The body takes whatever height the row leaves after the header. Panels in
       * one grid row are stretched to the tallest panel's height, so this wrapper
       * is what turns that extra height into balanced whitespace instead of a card
       * that ends early with dead space beneath it (UI-D05-VP5-B).
       */}
      <div className="@container/podium flex min-h-0 min-w-0 flex-1 flex-col justify-center">
        {renderBody()}
      </div>
    </div>
  );
};
