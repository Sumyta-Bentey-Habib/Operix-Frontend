"use client";

import type { ReactNode } from "react";
import { TaskDetailGlyph, type TaskDetailGlyphKind } from "./task-detail-glyphs";
import { taskDetailPanel, taskDetailPanelTitle, taskDetailWell } from "./task-detail-surface";

/**
 * Shared panel chrome for the Single Task Detail workspace: brand-tinted icon
 * well, heading, optional right-hand action and consistent padding/divider so
 * every supporting panel aligns on one baseline.
 */
export const TaskDetailPanel = ({
  glyph,
  title,
  action,
  children,
  className = "",
  bodyClassName = "px-4 pt-3 pb-4",
  divided = true,
  busy = false,
  id,
}: {
  glyph: TaskDetailGlyphKind;
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  divided?: boolean;
  busy?: boolean;
  id?: string;
}) => (
  <section
    id={id}
    className={`${taskDetailPanel} flex min-h-0 w-full flex-col ${className}`}
    data-task-panel={title}
    aria-busy={busy || undefined}
  >
    <div
      className={`flex items-center justify-between gap-3 px-4 pt-3.5 ${
        divided ? "border-b border-line-subtle pb-3" : "pb-1"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span aria-hidden="true" className={taskDetailWell}>
          <TaskDetailGlyph kind={glyph} size={15} />
        </span>
        <h2 className={taskDetailPanelTitle}>{title}</h2>
      </div>
      {action}
    </div>
    <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${bodyClassName}`}>{children}</div>
  </section>
);
