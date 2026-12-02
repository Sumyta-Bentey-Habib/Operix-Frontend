import { CalendarIcon } from "@/components/icons";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { formatDashboardAsOf } from "../../utils/dashboard-format";
import type { DashboardOverviewResponse } from "../../types/dashboard.types";

/**
 * Dashboard page introduction (UI-D05-VP1).
 *
 * The approved reference opens the page with a greeting, a single operational
 * line and the snapshot date - not with a repeated "Dashboard" title wrapped in
 * a role chip and a scope sentence. This component is now exactly that: one `h1`
 * ("Good morning, <name>"), one subtitle that states the viewer's real scope,
 * and the as-of date from the measured `/dashboard/overview` response.
 *
 * Removed in this batch, with the reason each existed:
 * - the `Dashboard` heading, which repeated the utility header and the browser
 *   tab and pushed every metric ~40px down;
 * - the `SUPER ADMIN / CHIEF` chip, whose role context already lives in the
 *   utility-header profile control, the profile menu and the document title;
 * - the separate scope sentence, folded into the subtitle so the introduction
 *   is one heading + one line instead of three stacked labels.
 *
 * The greeting is computed from the viewer's local hour. That is hydration-safe
 * here because this component only mounts after `useDashboardAnalytics` reports
 * an authenticated viewer, which never happens during the server render - the
 * server and the first client paint both render the loading state. The pure
 * `resolveDashboardGreetingPeriod` helper keeps the boundary testable.
 */

export type DashboardGreetingPeriod = "morning" | "afternoon" | "evening";

/** Morning < 12, afternoon < 18, evening otherwise; `null` for an unusable clock. */
export const resolveDashboardGreetingPeriod = (
  now: Date = new Date(),
): DashboardGreetingPeriod | null => {
  const hour = now.getHours();
  if (!Number.isFinite(hour)) return null;
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
};

const resolveSubtitle = (role?: string | null): string => {
  if (role === "SUPER_ADMIN") return DASHBOARD_STRINGS.hero.greeting.subtitle.superAdmin;
  if (role === "ADMIN") return DASHBOARD_STRINGS.hero.greeting.subtitle.admin;
  return DASHBOARD_STRINGS.hero.greeting.subtitle.member;
};

export const DashboardAnalyticsHeader = ({
  role,
  overview,
  displayName,
}: {
  role?: string | null;
  overview: DashboardOverviewResponse | null;
  /**
   * The authenticated profile name only. No email or identifier fallback: a
   * greeting is a human address, and the neutral greeting without a name is
   * better than addressing somebody by `USR-…` or an email local part.
   */
  displayName?: string | null;
}) => {
  const period = resolveDashboardGreetingPeriod();
  const greeting = period
    ? DASHBOARD_STRINGS.hero.greeting[period]
    : DASHBOARD_STRINGS.hero.greeting.fallback;
  const name = displayName?.trim() || null;
  const heading = name ? `${greeting}, ${name}` : greeting;

  const asOf = overview ? formatDashboardAsOf(overview.context.asOf) : null;

  return (
    <section
      aria-labelledby="dashboard-page-title"
      data-dashboard-intro=""
      className="flex min-h-[58px] min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 px-0.5"
    >
      <div className="grid min-w-0 gap-1">
        <h1
          id="dashboard-page-title"
          data-dashboard-greeting=""
          className="m-0 flex min-w-0 flex-wrap items-center gap-x-2 text-balance text-[1.7rem] leading-[1.16] font-bold text-ink max-[768px]:text-xl"
        >
          <span className="min-w-0 wrap-anywhere">{heading}</span>
          <span aria-hidden="true" className="text-2xl leading-none">
            {DASHBOARD_STRINGS.hero.greeting.wave}
          </span>
        </h1>
        <p className="m-0 max-w-[62ch] text-pretty text-sm leading-snug text-ink-secondary sm:text-base">
          {resolveSubtitle(role)}
        </p>
      </div>

      {/* UI-D05-VP3-A: the snapshot date is a metadata chip, not a control.
          `overview.context.asOf` is the measured moment the Overview was taken -
          not today's clock - and no dashboard-wide period filter exists, so the
          chip stays a non-interactive `div`: no picker, no tab stop, no "Last 30
          Days". The Completion Trends 7/30/90 selector remains the only period
          control on the page and is independent of this date. */}
      <div
        data-dashboard-intro-meta=""
        data-dashboard-snapshot=""
        className={[
          "inline-flex min-h-10 max-w-full min-w-0 items-center gap-2.5 rounded-[9px] border border-line-strong",
          "bg-elevated px-3.5 py-2 shadow-[var(--card-shadow)] sm:min-w-48 sm:justify-center",
        ].join(" ")}
      >
        <span aria-hidden="true" className="shrink-0 text-ink-muted">
          <CalendarIcon size={18} />
        </span>
        <span className="shrink-0 text-[0.72rem] leading-tight font-medium text-ink-muted">
          {DASHBOARD_STRINGS.hero.asOfLabel}
        </span>
        <strong
          className={[
            "min-w-0 text-[0.78rem] leading-tight font-bold tabular-nums",
            asOf ? "text-ink-secondary" : "text-ink-muted",
          ].join(" ")}
        >
          {asOf ?? DASHBOARD_STRINGS.hero.asOfUnavailable}
        </strong>
      </div>
    </section>
  );
};
