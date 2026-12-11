"use client";

import type { ReactNode } from "react";
import {
  taskCard,
  taskCardBody,
  taskCardHeader,
  taskCardNote,
  taskCardTitle,
  taskIconWell,
} from "./task-form-surface";

export interface TaskFormCardProps {
  /** Stable hook for visual probes and tests. */
  id: string;
  /** Reference-style section ordinal. */
  step: number;
  title: string;
  note: string;
  icon: ReactNode;
  /** Optional layout hook, e.g. letting this card absorb the column's spare height. */
  className?: string;
  children: ReactNode;
}

/**
 * One numbered workspace card.
 *
 * The ordinal and the icon are decorative: the heading itself carries the
 * accessible structure, so a screen reader hears "1. Task Details" without the
 * step being repeated as separate content.
 */
export const TaskFormCard = ({
  id,
  step,
  title,
  note,
  icon,
  className = "",
  children,
}: TaskFormCardProps) => (
  <section
    data-task-card={id}
    aria-labelledby={`task-card-${id}`}
    className={`${taskCard} ${className}`}
  >
    <header className={taskCardHeader}>
      <span aria-hidden="true" className={taskIconWell}>
        {icon}
      </span>
      <div className="min-w-0">
        <h2 id={`task-card-${id}`} className={taskCardTitle}>
          <span aria-hidden="true" className="mr-1.5 text-ink-muted">
            {step}.
          </span>
          {title}
        </h2>
        <p className={taskCardNote}>{note}</p>
      </div>
    </header>
    <div className={taskCardBody}>{children}</div>
  </section>
);
