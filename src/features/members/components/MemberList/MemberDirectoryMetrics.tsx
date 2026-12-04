import type { UserStatus } from "@/types/auth";
import type { Member } from "../../types/member.types";

export const directoryPanel =
  "min-w-0 rounded-[11px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";

const statusMetrics = [
  { key: "ACTIVE", label: "Active", color: "var(--color-positive)", path: "m7 12 3 3 7-7" },
  {
    key: "SUSPENDED",
    label: "Suspended",
    color: "var(--color-critical)",
    path: "m8 8 8 8m0-8-8 8",
  },
  { key: "INACTIVE", label: "Inactive", color: "var(--color-caution)", path: "M10 8v8m4-8v8" },
] as const;

/* Designations are free text, so colour follows rank in the list, not meaning. */
const designationTones = [
  "text-pink-500",
  "text-amber-400",
  "text-violet-400",
  "text-sky-400",
  "text-emerald-400",
  "text-slate-400",
];

const share = (count: number, total: number) => Math.round((count / total) * 100);

export function PeopleIcon({ size = 22 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.2a4 4 0 0 1 0 7.6" />
      <circle cx="9" cy="7" r="4" />
    </svg>
  );
}

export function countMemberStatuses(members: Member[]): Record<UserStatus, number> {
  const counts = { ACTIVE: 0, SUSPENDED: 0, INACTIVE: 0 };
  for (const member of members) counts[member.status]++;
  return counts;
}

export function MemberMetricCards({
  total,
  counts,
  filteredByTeam,
}: {
  total: number | null;
  counts: Record<UserStatus, number> | null;
  filteredByTeam: boolean;
}) {
  return (
    <dl
      aria-label="Member metrics"
      className="mt-3.5 grid grid-cols-2 gap-3.5 @min-[43rem]:grid-cols-4 @min-[66rem]:w-[86%]"
    >
      {[
        { key: "TOTAL", label: "Total Members", color: "var(--color-brand)", path: "" },
        ...statusMetrics,
      ].map(({ key, label, color, path }) => {
        const count = key === "TOTAL" ? total : counts?.[key as UserStatus];
        return (
          <div
            key={key}
            className={`flex min-h-[84px] min-w-0 items-center gap-2 rounded-[11px] border px-2.5 py-2.5 sm:gap-4 sm:px-3.5 ${key === "TOTAL" ? "border-brand/75 bg-brand-soft dark:bg-linear-to-br dark:from-brand/25 dark:to-elevated" : directoryPanel}`}
          >
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand @min-[62rem]:size-[52px] [&>svg]:@min-[62rem]:size-[30px]">
              {path ? (
                <svg
                  aria-hidden="true"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={color}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d={path} />
                </svg>
              ) : (
                <PeopleIcon size={24} />
              )}
            </div>
            <div className="min-w-0">
              <dt className="text-xs leading-tight font-semibold text-ink">{label}</dt>
              <dd className="mt-1 text-xl leading-none font-bold tabular-nums text-ink sm:text-2xl">
                {count == null ? "—" : count.toLocaleString()}
              </dd>
              <dd className="mt-1 text-[11px] leading-tight text-ink-secondary">
                {key === "TOTAL"
                  ? filteredByTeam
                    ? "Eligible Team Members"
                    : "Your authorized scope"
                  : "Current page"}
              </dd>
            </div>
          </div>
        );
      })}
    </dl>
  );
}

export function MemberAnalytics({
  members,
  counts,
  unavailable,
}: {
  members: Member[];
  counts: Record<UserStatus, number> | null;
  unavailable: string;
}) {
  const groups = new Map<string, number>();
  for (const member of members) {
    const label = member.designation?.trim() || "Not set";
    groups.set(label, (groups.get(label) ?? 0) + 1);
  }
  const designations = [...groups].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  const withOffsets =
    counts && members.length > 0
      ? statusMetrics.map((metric, i) => ({
          ...metric,
          size: (counts[metric.key] / members.length) * 100,
          offset:
            (statusMetrics.slice(0, i).reduce((sum, status) => sum + counts[status.key], 0) /
              members.length) *
            100,
        }))
      : [];
  const empty = counts ? "No Members on this page." : unavailable;
  const emptyClassName =
    "rounded-lg border border-line-subtle bg-subtle px-3 py-6 text-center text-xs text-ink-secondary";
  const header = (title: string) => (
    <header className="flex flex-wrap items-baseline justify-between gap-x-2">
      <h2 className="text-base font-bold text-balance text-ink">{title}</h2>
      <p className="text-[11px] text-ink-secondary">Current page</p>
    </header>
  );

  return (
    <aside
      aria-label="Member analytics"
      className="grid min-w-0 items-start gap-3 @min-[42rem]:grid-cols-2 @min-[66rem]:grid-cols-1"
    >
      <section
        className={`${directoryPanel} @container/overview flex flex-col gap-2.5 p-3.5`}
        aria-label="Member Overview"
      >
        {header("Member Overview")}
        {counts && members.length ? (
          <div className="flex min-w-0 items-center gap-2 @min-[16rem]/overview:gap-3">
            <div className="relative grid size-[92px] shrink-0 place-items-center @min-[16rem]/overview:size-[118px]">
              <svg aria-hidden="true" viewBox="0 0 120 120" className="size-full">
                {withOffsets
                  .filter(({ size }) => size > 0)
                  .map(({ key, color, offset, size }) => (
                    <circle
                      key={key}
                      cx="60"
                      cy="60"
                      r="51"
                      pathLength="100"
                      fill="none"
                      stroke={color}
                      strokeWidth="17"
                      strokeDasharray={`${size} ${100 - size}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 60 60)"
                    />
                  ))}
              </svg>
              <div className="absolute grid place-items-center text-center leading-tight">
                <strong className="text-xl tabular-nums text-ink">{members.length}</strong>
                <span className="text-xs text-ink">
                  {members.length === 1 ? "Member" : "Members"}
                </span>
              </div>
            </div>
            <ul className="grid min-w-0 flex-1 gap-2.5 text-xs">
              {statusMetrics.map(({ key, label, color }) => (
                <li key={key} className="flex flex-wrap items-center justify-between gap-x-1">
                  <span className="flex items-center gap-1.5 text-ink">
                    <svg aria-hidden="true" className="size-2.5 shrink-0" viewBox="0 0 8 8">
                      <circle cx="4" cy="4" r="4" fill={color} />
                    </svg>
                    {label}
                  </span>
                  <span className="ms-auto whitespace-nowrap tabular-nums">
                    <strong className="text-ink">{counts[key]}</strong>{" "}
                    <span className="text-[11px] text-ink-secondary">
                      ({share(counts[key], members.length)}%)
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className={emptyClassName}>{empty}</p>
        )}
      </section>
      <section
        className={`${directoryPanel} flex flex-col gap-2 p-3.5`}
        aria-label="Designation Distribution"
      >
        {header("Designation Distribution")}
        {counts && designations.length ? (
          <ul
            tabIndex={designations.length > 8 ? 0 : undefined}
            className="max-h-[21rem] overflow-y-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
          >
            {designations.map(([name, count], index) => {
              const tone = designationTones[index % designationTones.length];
              const percent = share(count, members.length);
              return (
                <li key={name} className="py-1.5">
                  <div className="flex items-start justify-between gap-3 text-[13px] leading-tight">
                    <span className="flex min-w-0 items-start gap-2 text-ink">
                      <svg
                        aria-hidden="true"
                        className={`mt-1 size-2.5 shrink-0 fill-current ${tone}`}
                        viewBox="0 0 8 8"
                      >
                        <circle cx="4" cy="4" r="4" />
                      </svg>
                      <span className="wrap-anywhere">{name}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">
                      <strong className="text-ink">{count}</strong>{" "}
                      <span className="inline-block min-w-11 text-right text-xs text-ink-secondary">
                        ({percent}%)
                      </span>
                    </span>
                  </div>
                  <svg
                    aria-hidden="true"
                    data-designation-share={percent}
                    viewBox="0 0 100 4"
                    preserveAspectRatio="none"
                    className={`mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-hover fill-current ${tone}`}
                  >
                    <rect width={(count / members.length) * 100} height="4" />
                  </svg>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={emptyClassName}>{empty}</p>
        )}
      </section>
    </aside>
  );
}
