"use client";

import type { ReactNode } from "react";
import { TeamDetailGlyph, type TeamDetailGlyphKind } from "./team-detail-glyphs";
import {
  teamDetailPanel,
  teamDetailPanelNote,
  teamDetailPanelTitle,
  teamDetailWell,
} from "./team-detail-surface";

/**
 * Shared panel chrome for the Single Team Detail workspace: brand-tinted icon
 * well, heading, optional note and right-hand action. Every panel uses this so
 * the header baseline and padding stay identical.
 */
export const TeamDetailPanel = ({
  glyph,
  title,
  note,
  action,
  children,
  className = "",
  bodyClassName = "",
  busy = false,
  id,
}: {
  glyph: TeamDetailGlyphKind;
  title: string;
  note?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  busy?: boolean;
  id?: string;
}) => (
  <section
    id={id}
    className={`${teamDetailPanel} flex h-full w-full min-h-0 scroll-mt-4 flex-col ${className}`}
    data-team-panel={title}
    aria-busy={busy || undefined}
  >
    <div className="flex items-start justify-between gap-3 px-4 pt-3.5">
      <div className="flex min-w-0 items-start gap-2.5">
        <span aria-hidden="true" className={teamDetailWell}>
          <TeamDetailGlyph kind={glyph} size={15} />
        </span>
        <div className="min-w-0">
          <h2 className={teamDetailPanelTitle}>{title}</h2>
          {note && <p className={teamDetailPanelNote}>{note}</p>}
        </div>
      </div>
      {action}
    </div>
    <div className={`flex min-h-0 flex-1 flex-col px-4 pt-3 pb-4 ${bodyClassName}`}>{children}</div>
  </section>
);
