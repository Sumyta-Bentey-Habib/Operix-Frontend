"use client";

import { TASK_DETAILS_STRINGS } from "@/utils/task-strings";
import type { TaskStatus } from "../../types/task.types";
import { TaskDetailGlyph } from "./task-detail-glyphs";
import { TaskDetailPanel } from "./TaskDetailPanel";
import { getTaskWorkflowSteps, type TaskWorkflowStep } from "./task-detail-view";

const NODE_CLASSES: Record<TaskWorkflowStep["state"], string> = {
  completed:
    "border border-brand bg-brand text-ink-onbrand shadow-[0_0_0_3px_var(--primary-emerald-light)]",
  current: "border-2 border-brand bg-elevated text-brand ring-4 ring-brand-soft",
  upcoming: "border border-line bg-subtle text-ink-muted",
  warning: "border-2 border-caution bg-elevated text-caution ring-4 ring-caution/10",
};

const LABEL_CLASSES: Record<TaskWorkflowStep["state"], string> = {
  completed: "text-ink",
  current: "text-brand",
  upcoming: "text-ink-secondary",
  warning: "text-caution",
};

export const TaskWorkflowPanel = ({ status }: { status: TaskStatus }) => {
  const steps = getTaskWorkflowSteps(status);

  return (
    <TaskDetailPanel
      glyph="layers"
      title={TASK_DETAILS_STRINGS.stepper.title}
      divided={false}
      bodyClassName="px-4 pt-1.5 pb-3.5"
      action={
        status === "CANCELLED" ? (
          <span className="inline-flex h-6 items-center rounded-full border border-critical/35 bg-critical/10 px-2.5 text-[10.5px] leading-none font-semibold tracking-wide text-critical uppercase">
            {TASK_DETAILS_STRINGS.stepper.stages.cancelled}
          </span>
        ) : undefined
      }
    >
      <ol
        className="m-0 flex list-none flex-col gap-3 p-0 @min-[42rem]:grid @min-[42rem]:grid-cols-5 @min-[42rem]:gap-0"
        data-task-workflow=""
      >
        {steps.map((step, idx) => (
          <li
            key={step.id}
            className="flex min-w-0 items-start gap-3 @min-[42rem]:flex-col @min-[42rem]:gap-0"
          >
            <div className="flex flex-col items-center self-stretch @min-[42rem]:w-full @min-[42rem]:flex-row @min-[42rem]:items-center">
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full text-[12px] leading-none font-bold ${NODE_CLASSES[step.state]}`}
                data-step-state={step.state}
              >
                {step.state === "completed" ? (
                  <TaskDetailGlyph kind="check" size={15} strokeWidth={2.4} />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </span>
              {idx < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`mt-1 block w-[2px] flex-1 rounded-full @min-[42rem]:mx-2.5 @min-[42rem]:mt-0 @min-[42rem]:h-[2px] @min-[42rem]:w-auto @min-[42rem]:flex-1 ${
                    step.state === "completed" ? "bg-brand" : "bg-line"
                  }`}
                />
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-0.5 pt-0.5 pb-1 @min-[42rem]:mt-2.5 @min-[42rem]:pb-0 @min-[42rem]:pt-0">
              <span
                className={`text-[12px] leading-tight font-semibold ${LABEL_CLASSES[step.state]}`}
              >
                {step.label}
              </span>
              <span className="text-[10.5px] leading-snug text-ink-muted">{step.subtitle}</span>
            </div>
          </li>
        ))}
      </ol>
    </TaskDetailPanel>
  );
};
