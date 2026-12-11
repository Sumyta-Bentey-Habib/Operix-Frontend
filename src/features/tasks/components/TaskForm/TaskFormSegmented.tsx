"use client";

import type { ReactNode } from "react";
import {
  taskCard,
  taskCardNote,
  taskCardTitle,
  taskIconWell,
  taskSegment,
  taskSegmentActive,
  taskSegmentIdle,
  taskSegmented,
} from "./task-form-surface";

export interface TaskFormSegmentedOption<TValue extends string> {
  value: TValue;
  label: string;
  disabled?: boolean;
}

export interface TaskFormSegmentedProps<TValue extends string> {
  /** Accessible name for the radio group. */
  label: string;
  value: TValue;
  options: TaskFormSegmentedOption<TValue>[];
  onChange: (value: TValue) => void;
  disabled?: boolean;
}

/**
 * Two-or-more option segmented control.
 *
 * It stays a real radiogroup so the existing keyboard contract (arrow keys move
 * between radios, Space selects) and the existing tests keep working; only the
 * visual treatment changed.
 */
export const TaskFormSegmented = <TValue extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: TaskFormSegmentedProps<TValue>) => (
  <div role="radiogroup" aria-label={label} className={taskSegmented}>
    {options.map((option) => {
      const selected = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={selected}
          disabled={disabled || option.disabled}
          className={`${taskSegment} ${selected ? taskSegmentActive : taskSegmentIdle}`}
          onClick={() => {
            if (disabled || option.disabled) return;
            onChange(option.value);
          }}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);

export interface TaskAsidePanelProps {
  id: string;
  title: string;
  note?: string;
  icon: ReactNode;
  badge?: ReactNode;
  /** Optional surface override (used by the brand-tinted tips card). */
  className?: string;
  children: ReactNode;
}

/** Supporting card in the right-hand column (AI, summary, settings, tips). */
export const TaskAsidePanel = ({
  id,
  title,
  note,
  icon,
  badge,
  className = "",
  children,
}: TaskAsidePanelProps) => (
  <section
    data-task-panel={id}
    aria-labelledby={`task-panel-${id}`}
    className={`${taskCard} ${className}`}
  >
    <header className="flex items-center gap-2.5 border-b border-line px-4 py-2">
      <span aria-hidden="true" className={taskIconWell}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <h2 id={`task-panel-${id}`} className={taskCardTitle}>
            {title}
          </h2>
          {badge}
        </div>
        {note ? <p className={taskCardNote}>{note}</p> : null}
      </div>
    </header>
    <div className="flex min-w-0 flex-1 flex-col gap-2 px-4 py-2">{children}</div>
  </section>
);
