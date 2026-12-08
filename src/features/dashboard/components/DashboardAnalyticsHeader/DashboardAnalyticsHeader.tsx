"use client";

import { useState } from "react";
import { useOpenAskOperix } from "@/components/layout/DashboardShell/ask-operix-context";
import { CalendarIcon } from "@/components/icons";
import { CalendarPopover, calendarPanel, cn, SmoothCalendar } from "@/components/ui/SmoothCalendar";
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

const AskOperixSparkle = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className="shrink-0 text-brand"
  >
    <path d="M10 5.5c.9 4.4 2.6 6.1 7 7-4.4.9-6.1 2.6-7 7-.9-4.4-2.6-6.1-7-7 4.4-.9 6.1-2.6 7-7ZM18.5 2c.4 2 1.1 2.7 3 3-1.9.4-2.6 1.1-3 3-.4-1.9-1.1-2.6-3-3 1.9-.3 2.6-1 3-3ZM19 16c.3 1.4.8 1.9 2.2 2.2-1.4.3-1.9.8-2.2 2.2-.3-1.4-.8-1.9-2.2-2.2 1.4-.3 1.9-.8 2.2-2.2Z" />
  </svg>
);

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
  const asOfIso = overview?.context.asOf ?? null;
  const openAskOperix = useOpenAskOperix();

  // UI-CAL-S1: the snapshot date opens a calendar, but browsing it is
  // informational only. Nothing here touches a query, so the snapshot metrics
  // can never be silently relabelled as a different period.
  const snapshotDate = asOfIso ? new Date(asOfIso) : null;
  // Browsing state is keyed to the snapshot it was chosen against, so a new
  // snapshot silently invalidates it without an effect or a cascading render.
  const [browsing, setBrowsing] = useState<{ iso: string; date: Date } | null>(null);
  const browsingDate = browsing && browsing.iso === asOfIso ? browsing.date : null;
  const calendarDate = browsingDate ?? snapshotDate ?? undefined;

  const snapshotContent = (
    <>
      <span aria-hidden="true" className="shrink-0 text-ink-muted">
        <CalendarIcon size={20} />
      </span>
      <span className="-me-1 shrink-0 text-sm leading-tight font-medium text-ink-muted">
        {DASHBOARD_STRINGS.hero.asOfLabel}
      </span>
      <strong
        className={[
          "min-w-0 text-[0.94rem] leading-tight font-semibold tabular-nums",
          asOf ? "text-ink" : "text-ink-muted",
        ].join(" ")}
      >
        {asOf ?? DASHBOARD_STRINGS.hero.asOfUnavailable}
      </strong>
    </>
  );

  return (
    <section
      aria-labelledby="dashboard-page-title"
      data-dashboard-intro=""
      className="flex min-h-[58px] min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 ps-0.5"
    >
      <div className="-mb-0.5 grid min-w-0 gap-[7px]">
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

      <div className="flex max-w-full min-w-0 flex-wrap items-center gap-x-7 gap-y-2 lg:mt-2">
        {/*
         * UI-CAL-S1: the snapshot date is still information, not a filter. It is
         * now an explicit control that opens the shared calendar, and the panel
         * states in its own words that browsing it changes nothing. No dashboard
         * endpoint accepts a page-wide period, so none is invented here.
         */}
        <div
          data-dashboard-intro-meta=""
          data-dashboard-snapshot=""
          className="inline-flex max-w-full min-w-0 items-center lg:min-w-[188px] lg:ps-[18px]"
        >
          {snapshotDate && asOf ? (
            <CalendarPopover
              label="Dashboard snapshot calendar"
              triggerLabel={`As of ${asOf}, open the snapshot calendar`}
              align="start"
              triggerClassName="inline-flex min-h-[42px] max-w-full min-w-0 -mx-1.5 cursor-pointer items-center gap-3 rounded-lg px-1.5 transition-colors duration-150 hover:bg-hover motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
              triggerContent={snapshotContent}
            >
              {() => (
                <div className={cn(calendarPanel, "w-[19rem] p-3")}>
                  <div className="mb-3 flex items-start gap-2">
                    <span aria-hidden="true" className="mt-0.5 shrink-0 text-brand">
                      <CalendarIcon size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">Snapshot date</p>
                      <p className="text-xs text-pretty text-ink-secondary">
                        {asOf} · latest available data
                      </p>
                    </div>
                  </div>
                  <SmoothCalendar
                    mode="single"
                    selected={calendarDate}
                    defaultMonth={snapshotDate}
                    onSelect={(date) => {
                      if (date && asOfIso) setBrowsing({ iso: asOfIso, date });
                    }}
                    modifiers={{ snapshot: snapshotDate }}
                  />
                  {/* <p className="mt-3 border-t border-line-subtle pt-2 text-[11px] leading-snug text-pretty text-ink-muted">
                    Dashboard figures always reflect the current available snapshot. Browsing this
                    calendar does not change Total Tasks, Completed, In Progress, Overdue or any
                    other metric.
                  </p> */}
                </div>
              )}
            </CalendarPopover>
          ) : (
            <div className="inline-flex min-h-[42px] max-w-full min-w-0 items-center gap-3">
              {snapshotContent}
            </div>
          )}
        </div>

        {openAskOperix ? (
          <button
            type="button"
            data-dashboard-ask=""
            onClick={openAskOperix}
            aria-haspopup="dialog"
            className={[
              "inline-flex h-[42px] min-w-[156px] shrink-0 cursor-pointer items-center justify-center gap-3 rounded-[8px] border px-4",
              "border-brand/70 bg-brand-soft text-[15px] font-semibold text-ink",
              "dark:border-[#a32f38] dark:bg-linear-to-r dark:from-[#31161a] dark:to-[#231114]",
              "transition-[border-color,filter] duration-150 hover:border-brand hover:brightness-110 motion-reduce:transition-none",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            ].join(" ")}
          >
            <AskOperixSparkle />
            {DASHBOARD_STRINGS.hero.askOperix}
          </button>
        ) : null}
      </div>
    </section>
  );
};
