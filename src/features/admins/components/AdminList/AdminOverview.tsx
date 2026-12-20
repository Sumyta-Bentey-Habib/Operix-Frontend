import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircleIcon } from "@/components/icons/CheckCircleIcon";
import { ClockIcon } from "@/components/icons/ClockIcon";
import { LockIcon } from "@/components/icons/LockIcon";
import { ShieldCheckIcon } from "@/components/icons/ShieldCheckIcon";
import { activityApi } from "@/features/activities/api/activity.api";
import type { ActivityRecord } from "@/features/activities/types/activity.types";
import type { Admin } from "../../types/admin.types";

const panelFrame = "min-w-0 rounded-[11px] border dark:bg-linear-to-b dark:to-elevated";
export const adminPanel = panelFrame + " border-line bg-elevated dark:from-subtle";

const statuses = [
  { key: "ACTIVE", label: "Active", color: "text-positive", Icon: CheckCircleIcon },
  { key: "INACTIVE", label: "Inactive", color: "text-ink-muted", Icon: ClockIcon },
  { key: "SUSPENDED", label: "Suspended", color: "text-critical", Icon: LockIcon },
] as const;

function countStatuses(admins: Admin[]) {
  return statuses.map((status) => ({
    ...status,
    count: admins.filter((admin) => admin.status === status.key).length,
  }));
}

export function AdminMetrics({
  admins,
  total,
  unavailable,
}: {
  admins: Admin[];
  total: number;
  unavailable: boolean;
}) {
  const metrics = [
    { key: "total", label: "Total Admins", count: total, Icon: ShieldCheckIcon },
    ...countStatuses(admins),
  ];
  return (
    <dl
      aria-label="Admin metrics"
      className="grid min-w-0 grid-cols-2 gap-2 @min-[48rem]:grid-cols-4 @min-[60rem]:w-[82%] @min-[60rem]:gap-3"
    >
      {metrics.map(({ key, label, count, Icon }) => (
        <div
          key={key}
          className={
            panelFrame +
            " flex min-h-[74px] items-center gap-2 px-2.5 py-2 sm:gap-3 sm:px-3 " +
            (key === "total"
              ? "border-brand/70 bg-brand/10 dark:from-brand/25"
              : "border-line bg-elevated dark:from-subtle")
          }
        >
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full bg-brand/10 text-brand sm:size-11"
          >
            <Icon size={22} />
          </span>
          <div className="min-w-0">
            <dt className="text-xs leading-tight font-semibold text-ink">{label}</dt>
            <dd className="text-xl leading-tight font-bold tabular-nums text-ink">
              {unavailable ? "—" : count.toLocaleString()}
            </dd>
            <dd className="text-[11px] leading-tight text-ink-secondary">
              {key === "total" ? "Admin directory" : "On this page"}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export function AdminStatusSummary({
  admins,
  unavailable,
}: {
  admins: Admin[];
  unavailable: boolean;
}) {
  const rows = countStatuses(admins);
  return (
    <section
      aria-label="Admin status summary"
      className={adminPanel + " grid content-start gap-2 p-3"}
    >
      <header>
        <h2 className="text-sm font-semibold text-balance text-ink">Admin Status Summary</h2>
        <p className="text-[11px] text-pretty text-ink-secondary">
          Accounts on the current directory page.
        </p>
      </header>
      <div className="grid min-w-0 grid-cols-[minmax(4rem,0.9fr)_minmax(0,1fr)] items-center gap-3">
        <div
          aria-hidden="true"
          className="relative mx-auto grid w-full max-w-32 place-items-center"
        >
          <svg viewBox="0 0 120 120" className="w-full fill-none">
            <circle cx="60" cy="60" r="46" strokeWidth="14" className="stroke-line" />
            {!unavailable &&
              admins.length > 0 &&
              rows.map((row, index) => {
                const size = (row.count / admins.length) * 100;
                const start =
                  (rows.slice(0, index).reduce((sum, item) => sum + item.count, 0) /
                    admins.length) *
                  100;
                if (!size) return null;
                return (
                  <circle
                    key={row.key}
                    cx="60"
                    cy="60"
                    r="46"
                    pathLength="100"
                    strokeWidth="14"
                    className={row.color + " stroke-current"}
                    strokeDasharray={size + " " + (100 - size)}
                    strokeDashoffset={-start}
                    transform="rotate(-90 60 60)"
                  />
                );
              })}
          </svg>
          <div className="absolute grid justify-items-center">
            <strong className="text-lg leading-none tabular-nums text-ink">
              {unavailable ? "—" : admins.length}
            </strong>
            <span className="text-[10px] text-ink-secondary">Admins</span>
          </div>
        </div>
        <ul className="grid gap-2 text-xs">
          {rows.map(({ key, count, color, label }) => (
            <li key={key} className="flex min-w-0 items-center gap-1.5 text-ink-secondary">
              <span
                aria-hidden="true"
                className={"size-2 shrink-0 rounded-full bg-current " + color}
              />
              <span className="min-w-0 flex-1 wrap-anywhere">{label}</span>
              <strong className="tabular-nums text-ink">{unavailable ? "—" : count}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const historyLabels: Record<string, string> = {
  ADMIN_CREATED: "Admin account created",
  ADMIN_UPDATED: "Admin profile updated",
  ADMIN_STATUS_CHANGED: "Admin status changed",
};
const eventDate = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function AdminActivity() {
  const [result, setResult] = useState<ActivityRecord[] | null>();
  useEffect(() => {
    const controller = new AbortController();
    void Promise.all(
      Object.keys(historyLabels).map((action) =>
        activityApi.list(
          { page: 1, limit: 3, entityType: "USER", action },
          { signal: controller.signal },
        ),
      ),
    ).then(
      (responses) => {
        if (!controller.signal.aborted)
          setResult(
            responses
              .flatMap(({ data }) => data)
              .filter(({ action }) => Object.hasOwn(historyLabels, action))
              .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
              .slice(0, 3),
          );
      },
      () => {
        if (!controller.signal.aborted) setResult(null);
      },
    );
    return () => controller.abort();
  }, []);

  return (
    <section
      aria-label="Recent Admin Activity"
      className={adminPanel + " flex min-h-0 flex-col gap-2 p-3"}
    >
      <header className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="text-sm font-semibold text-balance text-ink">Recent Admin Activity</h2>
        <Link
          href="/activity"
          className="rounded-md border border-line bg-subtle px-2 py-1 text-[11px] font-medium text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand"
        >
          Activity Feed
        </Link>
      </header>
      <div className="min-h-0 overflow-y-auto">
        {result?.length ? (
          <ul className="divide-y divide-line-subtle">
            {result.map((item) => (
              <li key={item.id} className="flex min-w-0 gap-2 py-2">
                <span aria-hidden="true" className="mt-1 size-2 shrink-0 rounded-full bg-brand" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">{historyLabels[item.action]}</p>
                  <p className="text-[11px] text-pretty text-ink-secondary">
                    {item.actor?.name ?? "System"} ·{" "}
                    <time dateTime={item.createdAt}>
                      {eventDate.format(new Date(item.createdAt))}
                    </time>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p
            role="status"
            className="rounded-lg border border-line-subtle bg-subtle p-3 text-xs text-pretty text-ink-secondary"
          >
            {result === undefined
              ? "Loading recent activity…"
              : result === null
                ? "Recent Admin activity is unavailable."
                : "No recent Admin activity."}
          </p>
        )}
      </div>
    </section>
  );
}
