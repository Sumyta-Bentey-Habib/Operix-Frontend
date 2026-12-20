"use client";

import React from "react";
import { HOME_STRINGS } from "@/constants/home-strings";
import { useCardTilt } from "../../hooks/useHomeMotion";
import { PreviewShot } from "../PreviewShot/PreviewShot";
import { PreviewFigure } from "./PreviewFigure";

/**
 * Tasks scene: the real Operix Tasks workspace with the actual Task Assignment
 * dialog layered in the foreground. Both surfaces are captured from the real
 * application with sanitized demonstration data.
 */
export const TasksPreview: React.FC = () => {
  const {
    ref: tiltRef,
    onPointerMove: handleTiltMove,
    onPointerLeave: handleTiltLeave,
  } = useCardTilt<HTMLDivElement>({
    baseRotateX: 1.55,
    baseRotateY: -2.8,
    maxTilt: 0.9,
    maxLift: 2.2,
    perspective: 1800,
    minWidth: 1024,
  });

  return (
    <PreviewFigure
      alt={HOME_STRINGS.platform.tasksAlt}
      caption={HOME_STRINGS.platform.tasksCaption}
      className="mx-auto w-full max-w-[1320px]"
      plain
    >
      <div className="relative pb-8 lg:pb-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 top-1/2 hidden h-96 w-96 -translate-y-1/2 bg-[radial-gradient(circle,var(--primary-emerald)_1px,transparent_1.6px)] opacity-55 sm:block"
          style={{
            backgroundSize: "7px 7px",
            maskImage: "radial-gradient(ellipse at center, black 0%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 0%, transparent 70%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 top-[54%] hidden h-80 w-80 -translate-y-1/2 bg-[radial-gradient(circle,var(--primary-emerald)_1px,transparent_1.6px)] opacity-45 sm:block"
          style={{
            backgroundSize: "7px 7px",
            maskImage: "radial-gradient(ellipse at center, black 0%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 0%, transparent 70%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[16%] top-1/2 h-[74%] w-[78%] -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_46%_42%,var(--primary-emerald-glow),transparent_66%)] opacity-35 blur-3xl"
        />

        <div
          ref={tiltRef}
          onPointerMove={handleTiltMove}
          onPointerLeave={handleTiltLeave}
          data-home-tasks-scene="true"
          className="home-scene-tilt relative overflow-hidden rounded-[24px] border border-line-strong/70 bg-canvas shadow-[0_46px_120px_-36px_rgba(0,0,0,0.95),0_26px_70px_-42px_var(--primary-emerald-glow),inset_0_1px_0_rgba(255,255,255,0.07)] transition-transform duration-500 ease-out will-change-transform motion-reduce:transition-none xl:mr-[220px]"
        >
          <PreviewShot name="tasks" width={1672} height={941} />
        </div>

        <div
          data-home-tasks-foreground="true"
          className="home-reveal-child relative z-20 mx-auto mt-4 w-full max-w-[300px] overflow-hidden rounded-[20px] border border-line-strong/80 bg-canvas shadow-[0_46px_110px_-30px_rgba(0,0,0,0.95),0_22px_64px_-34px_var(--primary-emerald-glow),inset_0_1px_0_rgba(255,255,255,0.08)] sm:max-w-[340px] xl:absolute xl:bottom-0 xl:right-0 xl:mt-0 xl:w-[360px] xl:max-w-none"
          style={{ "--child-delay": "180ms" } as React.CSSProperties}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 z-10 h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent"
          />
          <PreviewShot name="assign-dialog" width={620} height={802} />
        </div>
      </div>
    </PreviewFigure>
  );
};
