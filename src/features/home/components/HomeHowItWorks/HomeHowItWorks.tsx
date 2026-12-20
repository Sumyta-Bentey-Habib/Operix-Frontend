"use client";

import React, { type CSSProperties, useRef } from "react";
import { HOME_STRINGS } from "@/constants/home-strings";
import { useWorkflowScrollStage } from "../../hooks/useHomeMotion";
import { HomeReveal } from "../HomeReveal/HomeReveal";
import { WorkflowStagePreview } from "../HomePreviews/WorkflowStagePreview";

const CONTAINER_CLASS =
  "mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-[clamp(2rem,6.5vw,6.5rem)]";

const STEPS = HOME_STRINGS.howItWorks.steps;

/**
 * From Task to Outcome: an editorial walkthrough of the real Operix task
 * lifecycle. On desktop the sticky product scene is pinned inside a finite
 * scroll runway so scrolling down advances Create -> Assign -> Submit -> Review
 * and scrolling up reverses it; below desktop the four chapters stack in normal
 * document flow with their own authentic preview. Step controls remain
 * available as shortcuts and scroll to the matching chapter position.
 */
export const HomeHowItWorks: React.FC = () => {
  const stepButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const totalSteps = STEPS.length;
  const { runwayRef, stageRef, chapterRefs, activeStep, goToStep } = useWorkflowScrollStage<
    HTMLDivElement,
    HTMLDivElement,
    HTMLElement
  >({
    stageCount: totalSteps,
    desktopMinWidth: 1024,
  });
  const activeStepTitle = STEPS[activeStep]?.title ?? "";
  const runwayStyle = {
    "--hiw-stage-scroll": "clamp(400px, 56vh, 560px)",
  } as CSSProperties;

  const selectStep = (index: number, moveFocus = false) => {
    const clamped = ((index % totalSteps) + totalSteps) % totalSteps;
    goToStep(clamped);
    if (moveFocus) {
      stepButtonRefs.current[clamped]?.focus({ preventScroll: true });
    }
  };

  const handleStepKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        event.preventDefault();
        selectStep(index + 1, true);
        break;
      case "ArrowUp":
      case "ArrowLeft":
        event.preventDefault();
        selectStep(index - 1, true);
        break;
      case "Home":
        event.preventDefault();
        selectStep(0, true);
        break;
      case "End":
        event.preventDefault();
        selectStep(totalSteps - 1, true);
        break;
      default:
        break;
    }
  };

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="relative scroll-mt-8 bg-canvas"
    >
      <div
        ref={runwayRef}
        data-workflow-runway="true"
        style={runwayStyle}
        className="relative lg:h-[calc(100dvh_+_3_*_var(--hiw-stage-scroll))]"
      >
        <div
          ref={stageRef}
          data-workflow-stage="true"
          className="relative lg:sticky lg:top-0 lg:flex lg:h-dvh lg:items-center"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block"
          >
            <div className="absolute -left-32 top-16 h-[460px] w-[520px] bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_68%)] opacity-20 blur-3xl" />
            <div className="absolute right-[4%] top-1/2 h-[620px] w-[700px] -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_65%)] opacity-30 blur-3xl" />
          </div>

          <div className={`${CONTAINER_CLASS} relative w-full py-16 sm:py-20 lg:py-0`}>
            <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start lg:gap-10 xl:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] xl:gap-14 2xl:gap-16">
              <div className="min-w-0">
                <HomeReveal>
                  <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-brand">
                    <span aria-hidden="true" className="h-px w-7 bg-brand/60" />
                    {HOME_STRINGS.howItWorks.eyebrow}
                  </p>
                  <h2
                    id="how-it-works-title"
                    aria-label={`${HOME_STRINGS.howItWorks.titleLead} ${HOME_STRINGS.howItWorks.titleAccent}`}
                    className="mt-4 text-balance text-[clamp(2.6rem,4.7vw,4.85rem)] font-semibold leading-[0.94] tracking-[-0.055em]"
                  >
                    <span className="block text-ink">{HOME_STRINGS.howItWorks.titleLead}</span>
                    <span className="block bg-[linear-gradient(90deg,var(--primary-emerald),var(--primary-emerald-hover))] bg-clip-text text-transparent">
                      {HOME_STRINGS.howItWorks.titleAccent}
                    </span>
                  </h2>
                  <p className="mt-5 max-w-[430px] text-[15px] leading-relaxed text-ink-secondary lg:text-[16px]">
                    {HOME_STRINGS.howItWorks.description}
                  </p>
                </HomeReveal>

                <HomeReveal delay={80} className="mt-7 lg:mt-6 xl:mt-9">
                  <div
                    className="flex items-center justify-between gap-4"
                    data-workflow-progress={activeStep}
                  >
                    <span className="text-[11px] font-medium tabular-nums tracking-[0.08em] text-ink-secondary">
                      <span className="text-ink-muted">{HOME_STRINGS.howItWorks.stagePrefix} </span>
                      {String(activeStep + 1).padStart(2, "0")} /{" "}
                      {String(totalSteps).padStart(2, "0")}
                    </span>
                    <span className="text-[11px] font-medium text-brand">{activeStepTitle}</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
                    {STEPS.map((step, index) => (
                      <span
                        key={step.id}
                        className={[
                          "h-[3px] rounded-full transition-colors duration-500 motion-reduce:transition-none",
                          index < activeStep
                            ? "bg-brand"
                            : index === activeStep
                              ? "bg-brand/80 shadow-[0_0_12px_var(--primary-emerald-glow)]"
                              : "bg-line",
                        ].join(" ")}
                      />
                    ))}
                  </div>

                  <ol
                    aria-label={HOME_STRINGS.howItWorks.progressLabel}
                    className="relative mt-6 grid gap-2 sm:grid-cols-2 lg:mt-5 lg:grid-cols-1 lg:gap-0 xl:mt-7"
                  >
                    {STEPS.map((step, index) => {
                      const active = index === activeStep;
                      const complete = index < activeStep;
                      return (
                        <li key={step.id} className="relative">
                          {index < totalSteps - 1 && (
                            <span
                              aria-hidden="true"
                              className="absolute left-[23px] top-[52px] hidden h-[calc(100%-28px)] w-px bg-line lg:block"
                            >
                              <span
                                className={[
                                  "absolute inset-x-0 top-0 block bg-brand transition-[height] duration-500 ease-out motion-reduce:transition-none",
                                  complete ? "h-full" : "h-0",
                                ].join(" ")}
                              />
                            </span>
                          )}
                          <button
                            ref={(node) => {
                              stepButtonRefs.current[index] = node;
                            }}
                            type="button"
                            data-workflow-step={index}
                            data-workflow-step-state={
                              active ? "active" : complete ? "complete" : "upcoming"
                            }
                            aria-current={active ? "step" : undefined}
                            aria-label={`${String(index + 1).padStart(2, "0")} ${step.title}`}
                            aria-describedby={`workflow-step-desc-${step.id}`}
                            aria-controls="workflow-stage-preview"
                            onClick={() => selectStep(index)}
                            onKeyDown={(event) => handleStepKeyDown(event, index)}
                            className={[
                              "group relative flex w-full items-start gap-3 rounded-[16px] border px-3 py-2 text-left transition-[background-color,border-color,box-shadow] duration-300 motion-reduce:transition-none xl:gap-4 xl:py-3",
                              active
                                ? "border-brand/35 bg-brand-soft/45 shadow-[0_18px_50px_-32px_rgba(0,0,0,0.85)]"
                                : "border-transparent hover:border-line hover:bg-subtle/50 focus-visible:border-line",
                              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                            ].join(" ")}
                          >
                            <span
                              className={[
                                "relative z-10 grid size-10 shrink-0 place-items-center rounded-full border text-[11.5px] font-semibold tabular-nums transition-[background-color,border-color,color,box-shadow,transform] duration-300 motion-reduce:transition-none",
                                active
                                  ? "scale-105 border-brand bg-brand text-ink-onbrand shadow-[0_0_0_5px_var(--primary-emerald-glow)]"
                                  : complete
                                    ? "border-brand/35 bg-brand-soft text-brand"
                                    : "border-line-strong bg-canvas text-ink-muted group-hover:border-brand/30 group-hover:text-ink-secondary",
                              ].join(" ")}
                            >
                              {complete ? (
                                <svg
                                  width="13"
                                  height="13"
                                  viewBox="0 0 14 14"
                                  fill="none"
                                  aria-hidden="true"
                                >
                                  <path
                                    d="M3 7.2 5.7 9.9 11 4.3"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              ) : (
                                String(index + 1).padStart(2, "0")
                              )}
                            </span>
                            <span className="min-w-0 flex-1 pt-0.5">
                              <span
                                className={[
                                  "flex flex-wrap items-center gap-2 text-[17px] font-semibold tracking-[-0.03em] transition-colors duration-300 motion-reduce:transition-none sm:text-[19px] lg:text-[20px] xl:text-[21px]",
                                  active
                                    ? "text-ink"
                                    : complete
                                      ? "text-ink-secondary"
                                      : "text-ink-muted",
                                ].join(" ")}
                              >
                                {step.title}
                                {active && (
                                  <span className="rounded-full border border-brand/30 bg-canvas/60 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-brand">
                                    Selected
                                  </span>
                                )}
                              </span>
                              <span
                                id={`workflow-step-desc-${step.id}`}
                                className={[
                                  "mt-1 text-[12.5px] leading-relaxed transition-colors duration-300 motion-reduce:transition-none lg:text-[13px] xl:mt-1.5 xl:text-[13.5px]",
                                  active
                                    ? "block text-ink-secondary"
                                    : "hidden text-ink-muted lg:block",
                                ].join(" ")}
                              >
                                {step.description}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </HomeReveal>
              </div>

              <HomeReveal kind="right" delay={100} className="hidden min-w-0 lg:block lg:pt-2">
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-8 -bottom-10 -top-10 -z-10 hidden bg-[radial-gradient(ellipse_at_50%_46%,var(--primary-emerald-glow),transparent_66%)] opacity-40 blur-3xl lg:block"
                  />
                  <WorkflowStagePreview activeStep={activeStep} />
                </div>
              </HomeReveal>
            </div>

            <div data-workflow-mobile-chapters="true" className="mt-12 grid gap-10 lg:hidden">
              {STEPS.map((step, index) => {
                const active = index === activeStep;
                const complete = index < activeStep;
                return (
                  <article
                    key={step.id}
                    ref={(node) => {
                      chapterRefs.current[index] = node;
                    }}
                    id={`how-it-works-chapter-${step.id}`}
                    aria-labelledby={`workflow-chapter-title-${step.id}`}
                    data-workflow-chapter={step.id}
                    data-workflow-chapter-step={index}
                    data-workflow-chapter-state={
                      active ? "active" : complete ? "complete" : "upcoming"
                    }
                    className={[
                      "scroll-mt-6 rounded-[22px] border p-2 transition-colors duration-300 motion-reduce:transition-none sm:p-3",
                      active ? "border-brand/30 bg-brand-soft/20" : "border-transparent",
                    ].join(" ")}
                  >
                    <div className="px-2 pb-4 pt-2 sm:px-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
                        {HOME_STRINGS.howItWorks.stagePrefix} {String(index + 1).padStart(2, "0")} /{" "}
                        {String(totalSteps).padStart(2, "0")}
                      </p>
                      <h3
                        id={`workflow-chapter-title-${step.id}`}
                        className="mt-2 text-[24px] font-semibold tracking-[-0.035em] text-ink sm:text-[28px]"
                      >
                        {step.title}
                      </h3>
                      <p className="mt-2 max-w-[560px] text-[14px] leading-relaxed text-ink-secondary">
                        {step.description}
                      </p>
                    </div>
                    <WorkflowStagePreview
                      activeStep={index}
                      previewId={`workflow-stage-preview-mobile-${step.id}`}
                      variant="single"
                      showHeader={false}
                    />
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
