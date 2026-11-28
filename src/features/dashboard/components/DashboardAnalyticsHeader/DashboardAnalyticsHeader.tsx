import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { formatDashboardAsOf } from "../../utils/dashboard-format";
import type { DashboardOverviewResponse } from "../../types/dashboard.types";
import styles from "../DashboardAnalytics.module.css";

/**
 * Dashboard page introduction (UI-D04-A, compacted in UI-D05-C1b).
 *
 * One page-level `h1`, the role identifier, a single context line that says what
 * the viewer is actually looking at, and the snapshot date.
 *
 * UI-D05-C1b: this is a page header band, not a hero card. The previous version
 * wrapped the same four facts in a 24px-padded card with a border, a 20px radius,
 * a shadow and a red left edge, which cost 121px of vertical space at 1440px
 * before the reader reached a single metric. The band is ~58px and carries the
 * same information.
 *
 * The snapshot date remains static text sourced from the `/dashboard/overview`
 * response. The previous date picker changed only its own label and never reached
 * a request, so it was removed rather than left as a false affordance.
 */
export const DashboardAnalyticsHeader = ({
  role,
  overview,
}: {
  role?: string | null;
  overview: DashboardOverviewResponse | null;
}) => {
  const roleLabel =
    role === "SUPER_ADMIN"
      ? DASHBOARD_STRINGS.roles.superAdmin
      : role === "ADMIN"
        ? DASHBOARD_STRINGS.roles.admin
        : DASHBOARD_STRINGS.roles.member;

  const scopeLabel =
    role === "SUPER_ADMIN"
      ? DASHBOARD_STRINGS.hero.scope.superAdmin
      : role === "ADMIN"
        ? DASHBOARD_STRINGS.hero.scope.admin
        : DASHBOARD_STRINGS.hero.scope.member;

  const asOf = overview ? formatDashboardAsOf(overview.context.asOf) : null;

  return (
    <section
      className={styles.intro}
      data-dashboard-intro=""
      aria-labelledby="dashboard-page-title"
    >
      <div className={styles.introIdentity}>
        <div className={styles.introTitleRow}>
          <h1 id="dashboard-page-title">{DASHBOARD_STRINGS.hero.heading}</h1>
          {role ? (
            <span className={styles.roleBadge} data-role={role}>
              {roleLabel}
            </span>
          ) : null}
        </div>
        <p className={styles.introScope}>{scopeLabel}</p>
      </div>
      <div className={styles.introMeta} data-dashboard-intro-meta="">
        <span>{DASHBOARD_STRINGS.hero.asOfLabel}</span>
        <strong>{asOf ?? DASHBOARD_STRINGS.hero.asOfUnavailable}</strong>
      </div>
    </section>
  );
};
