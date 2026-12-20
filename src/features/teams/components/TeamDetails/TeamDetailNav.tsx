"use client";

import Link from "next/link";
import { TeamDetailGlyph, type TeamDetailGlyphKind } from "./team-detail-glyphs";

const pillBase =
  "inline-flex h-8 items-center gap-1.5 rounded-[9px] border px-3 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";
const activePill = "border-brand bg-brand text-ink-onbrand";
const quietPill =
  "border-line bg-elevated text-ink-secondary hover:border-line-strong hover:bg-hover hover:text-ink";

/**
 * Supported Team section navigation only: real in-page anchors and the existing
 * Team KPI route. Tasks/Documents/Activity/Settings deep links do not exist, so
 * no dead tabs are rendered.
 */
export const TeamDetailNav = ({
  teamId,
  memberCount,
}: {
  teamId: string;
  memberCount: number | null;
}) => {
  const items: {
    key: string;
    label: string;
    href: string;
    glyph: TeamDetailGlyphKind;
    active?: boolean;
  }[] = [
    { key: "overview", label: "Overview", href: "#team-overview", glyph: "overview", active: true },
    {
      key: "members",
      label: memberCount === null ? "Members" : `Members (${memberCount})`,
      href: "#team-members",
      glyph: "people",
    },
    {
      key: "kpis",
      label: "Team KPIs",
      href: `/kpi/teams/${teamId}`,
      glyph: "chart",
    },
  ];

  return (
    <nav aria-label="Team sections" className="flex min-w-0 flex-wrap items-center gap-2">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          className={`${pillBase} ${item.active ? activePill : quietPill}`}
          {...(item.active ? { "aria-current": "location" as const } : {})}
        >
          <TeamDetailGlyph kind={item.glyph} size={14} />
          {item.label}
        </Link>
      ))}
    </nav>
  );
};
