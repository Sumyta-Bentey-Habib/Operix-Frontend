"use client";

import React from "react";
import { HOME_STRINGS } from "@/constants/home-strings";
import { PreviewShot } from "../PreviewShot/PreviewShot";
import { PreviewFigure } from "./PreviewFigure";

export interface WorkflowStagePreviewProps {
  activeStep?: number;
  className?: string;
  /** DOM id for aria-controls; desktop default stays `workflow-stage-preview`. */
  previewId?: string;
  /** Desktop crossfades all scenes; mobile chapters render only their own scene. */
  variant?: "crossfade" | "single";
  /** Mobile chapters supply their own stage heading, so the badge can be hidden. */
  showHeader?: boolean;
}

const STEPS = HOME_STRINGS.howItWorks.steps;

/**
 * How It Works product scene: each story chapter maps to a real Operix
 * interface captured from the application with sanitized demonstration data.
 * All scenes share one aspect ratio so the crossfade keeps a stable frame.
 */
export const WorkflowStagePreview: React.FC<WorkflowStagePreviewProps> = ({
  activeStep = 0,
  className = "",
  previewId = "workflow-stage-preview",
  variant = "crossfade",
  showHeader = true,
}) => {
  const clampedStep = Math.max(0, Math.min(STEPS.length - 1, activeStep));
  const active = STEPS[clampedStep];

  return (
    <div
      id={previewId}
      className={className}
      data-workflow-preview={active.id}
      data-workflow-preview-step={clampedStep}
      data-workflow-preview-variant={variant}
    >
      {showHeader && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span
            data-workflow-active-stage="true"
            className="inline-flex items-center gap-2 rounded-full border border-brand/35 bg-brand-soft px-3 py-1.5 text-[11px] font-semibold text-brand transition-colors duration-300 motion-reduce:transition-none"
          >
            <span className="font-medium text-brand/80">
              {HOME_STRINGS.howItWorks.stagePrefix} {String(clampedStep + 1).padStart(2, "0")}
            </span>
            <span aria-hidden="true" className="size-1 rounded-full bg-brand" />
            {active.title}
          </span>
          <span className="text-[9.5px] font-medium uppercase tracking-[0.18em] text-ink-muted">
            {HOME_STRINGS.howItWorks.previewMarker}
          </span>
        </div>
      )}
      <PreviewFigure
        alt={active.previewAlt}
        caption={HOME_STRINGS.howItWorks.previewCaption}
        className="w-full"
        frameClassName="rounded-[22px]"
      >
        <div className="grid" data-home-workflow-preview="true">
          {variant === "single" ? (
            <div
              key={active.id}
              data-workflow-scene={active.id}
              data-active="true"
              className="col-start-1 row-start-1"
            >
              <PreviewShot name={active.previewName} width={880} height={720} />
            </div>
          ) : (
            STEPS.map((step, index) => {
              const isActive = index === clampedStep;
              return (
                <div
                  key={step.id}
                  data-workflow-scene={step.id}
                  data-active={isActive ? "true" : "false"}
                  className={[
                    "col-start-1 row-start-1 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none",
                    isActive
                      ? "scale-100 opacity-100"
                      : "pointer-events-none scale-[0.985] opacity-0",
                  ].join(" ")}
                >
                  <PreviewShot name={step.previewName} width={880} height={720} />
                </div>
              );
            })
          )}
        </div>
      </PreviewFigure>
    </div>
  );
};
