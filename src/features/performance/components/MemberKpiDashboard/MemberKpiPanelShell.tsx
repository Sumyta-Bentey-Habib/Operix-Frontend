"use client";

import type { ReactNode } from "react";
import { MemberKpiGlyph, type MemberKpiGlyphKind } from "./member-kpi-glyphs";
import {
  memberKpiPanel,
  memberKpiPanelNote,
  memberKpiPanelTitle,
  memberKpiWell,
} from "./member-kpi-surface";

/**
 * The reference's panel chrome: brand-tinted icon well, title, one-line note and
 * an optional right-hand control. Every panel on the page uses this so the
 * header baseline and padding are identical.
 */
export const MemberKpiPanelShell = ({
  glyph,
  title,
  note,
  action,
  children,
  className = "",
  bodyClassName = "",
}: {
  glyph: MemberKpiGlyphKind;
  title: string;
  note?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) => (
  <section
    className={`${memberKpiPanel} flex h-full w-full min-h-0 flex-col ${className}`}
    data-kpi-panel={title}
  >
    <div className="flex items-start justify-between gap-3 px-4 pt-3.5">
      <div className="flex min-w-0 items-start gap-2.5">
        <span aria-hidden="true" className={memberKpiWell}>
          <MemberKpiGlyph kind={glyph} size={15} />
        </span>
        <div className="min-w-0">
          <h2 className={memberKpiPanelTitle}>{title}</h2>
          {note && <p className={memberKpiPanelNote}>{note}</p>}
        </div>
      </div>
      {action}
    </div>
    <div className={`flex min-h-0 flex-1 flex-col px-4 pt-3 pb-4 ${bodyClassName}`}>{children}</div>
  </section>
);
