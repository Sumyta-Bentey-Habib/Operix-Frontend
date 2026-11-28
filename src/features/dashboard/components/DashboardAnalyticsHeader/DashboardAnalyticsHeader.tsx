import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { formatDashboardAsOf } from "../../utils/dashboard-format";
import type { DashboardOverviewResponse } from "../../types/dashboard.types";
import styles from "../DashboardAnalytics.module.css";

/**
 * Dashboard hero (UI-D04-A).
 *
 * One page-level `h1`, the role identifier, and a single context line that says
 * what the viewer is actually looking at. The previous copy ("Operational
 * snapshot" + a two-sentence welcome) repeated information already carried by the
 * utility header and competed with the heading.
 *
 * The snapshot date is static text sourced from the `/dashboard/overview`
 * response. The previous date picker changed only its own label and never
 * reached a request, so it was removed rather than left as a false affordance.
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
    <section className={styles.hero}>
      <div className={styles.heroIdentity}>
        <div className={styles.heroTitleRow}>
          <h1>{DASHBOARD_STRINGS.hero.heading}</h1>
          {role ? (
            <span className={styles.roleBadge} data-role={role}>
              {roleLabel}
            </span>
          ) : null}
        </div>
        <p className={styles.heroContext}>{scopeLabel}</p>
      </div>
      <div className={styles.contextPill}>
        <span>{DASHBOARD_STRINGS.hero.asOfLabel}</span>
        <strong>{asOf ?? DASHBOARD_STRINGS.hero.asOfUnavailable}</strong>
      </div>
    </section>
  );
};
