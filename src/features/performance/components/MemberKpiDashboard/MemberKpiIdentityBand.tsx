"use client";

import type { MemberPerformanceIdentity } from "@/features/performance/types/performance.types";
import type { UserStatus } from "@/types/auth";
import { MemberKpiGlyph } from "./member-kpi-glyphs";
import {
  memberKpiBandWell,
  memberKpiChip,
  memberKpiMuted,
  memberKpiPanel,
} from "./member-kpi-surface";
import type { MemberKpiTone, MemberStatCard } from "./member-kpi-metrics";

const initialsOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "—";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const STATUS_LABEL: Record<UserStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
};

const chipToneClass: Record<MemberKpiTone, string> = {
  positive: "border-positive/30 bg-positive/10 text-positive",
  critical: "border-critical/30 bg-critical/10 text-critical",
  caution: "border-caution/30 bg-caution/10 text-caution",
  brand: "border-brand/30 bg-brand/10 text-brand",
  "brand-soft": "border-line bg-field text-ink-secondary",
  neutral: "border-line bg-field text-ink-secondary",
};

const StatCell = ({ card }: { card: MemberStatCard }) => (
  <div
    className="flex min-w-0 items-center gap-3 border-line px-3.5 py-3.5 [&:nth-child(even)]:border-l @min-[46rem]:[&:nth-child(n+2)]:border-l @min-[60rem]:border-l @min-[60rem]:px-4"
    data-kpi-stat={card.key}
  >
    <span aria-hidden="true" className={memberKpiBandWell}>
      <MemberKpiGlyph kind={card.glyph} size={19} />
    </span>
    <div className="min-w-0">
      <dt className="truncate text-[11.5px] leading-tight font-semibold text-ink-secondary">
        {card.label}
      </dt>
      <dd className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
        <span className="text-[2rem] leading-none font-bold tabular-nums text-ink">
          {card.value}
        </span>
        {card.suffix && (
          <span className="text-[11.5px] leading-none font-medium text-ink-secondary">
            {card.suffix}
          </span>
        )}
        {card.chip && (
          <span
            className={`ml-0.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${chipToneClass.neutral}`}
          >
            {card.chip}
          </span>
        )}
        <span className="sr-only">{card.description}</span>
      </dd>
    </div>
  </div>
);

export const MemberKpiIdentityBand = ({
  member,
  status,
  cards,
  state,
  onRetry,
}: {
  member: MemberPerformanceIdentity | null;
  status: UserStatus | null;
  cards: MemberStatCard[];
  state: "loading" | "ready" | "error";
  onRetry: () => void;
}) => {
  const name = member?.name ?? null;
  const role = member?.designation ?? null;
  const employeeId = member?.employeeId ?? null;
  const teamName = member?.teamName ?? null;
  const subtitle = [role, employeeId].filter(Boolean).join(" | ");

  return (
    <section
      aria-label="Your performance summary"
      className={`${memberKpiPanel} overflow-hidden`}
      data-kpi-hero=""
    >
      <div className="flex flex-col @min-[60rem]:flex-row @min-[60rem]:items-stretch">
        <div className="flex min-w-0 items-center gap-3.5 px-4 py-3.5 @min-[60rem]:w-[32%] @min-[60rem]:shrink-0 @min-[60rem]:px-5 @min-[60rem]:py-4">
          <span
            aria-hidden="true"
            className="grid size-[62px] shrink-0 place-items-center rounded-full border border-brand/35 bg-brand-soft text-[1.15rem] font-bold text-brand dark:bg-linear-to-br dark:from-brand/40 dark:to-[#2a1316] @min-[60rem]:size-[74px] @min-[60rem]:text-[1.3rem]"
          >
            {name ? (
              initialsOf(name)
            ) : (
              <MemberKpiGlyph kind="people" size={24} className="opacity-70" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-[1.45rem] leading-tight font-bold text-ink">
              {name ?? "—"}
            </h2>
            {state === "loading" ? (
              <p className={memberKpiMuted}>Loading profile…</p>
            ) : state === "error" ? (
              <p className="mt-0.5 text-[11px] font-semibold text-critical">Profile unavailable</p>
            ) : subtitle ? (
              <p className="mt-0.5 truncate text-[12.5px] text-ink-secondary">{subtitle}</p>
            ) : null}

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {teamName && (
                <span className={memberKpiChip}>
                  <MemberKpiGlyph kind="people" size={12} />
                  {teamName}
                </span>
              )}
              {status && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    status === "ACTIVE"
                      ? "border-positive/30 bg-positive/10 text-positive"
                      : "border-caution/30 bg-caution/10 text-caution"
                  }`}
                >
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                  {STATUS_LABEL[status]}
                </span>
              )}
              {state === "error" && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-field px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        </div>

        <dl
          aria-label="Personal KPI summary"
          className="grid min-w-0 grid-cols-2 border-t border-line @min-[46rem]:grid-cols-4 @min-[60rem]:flex-1 @min-[60rem]:border-t-0"
        >
          {cards.map((card) => (
            <StatCell key={card.key} card={card} />
          ))}
        </dl>
      </div>
    </section>
  );
};
