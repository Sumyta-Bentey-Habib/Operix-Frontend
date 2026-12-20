"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RevealState = "idle" | "armed" | "shown";

export interface UseRevealOptions {
  threshold?: number;
  rootMargin?: string;
}

/**
 * Arms below-the-fold content after mount, then reveals it once on entry.
 * Initial state stays visible so SSR, no-JS and reduced-motion users never
 * receive hidden content.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>({
  threshold = 0.16,
  rootMargin = "0px 0px -8% 0px",
}: UseRevealOptions = {}) {
  const ref = useRef<T>(null);
  const [state, setState] = useState<RevealState>("idle");

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      return;
    }

    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
    const rect = element.getBoundingClientRect();
    if (rect.top < viewportHeight * 0.92 && rect.bottom > 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setState("shown");
          observer.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    observer.observe(element);

    const arm = () => setState("armed");
    const armFrame =
      typeof window.requestAnimationFrame === "function"
        ? window.requestAnimationFrame(arm)
        : window.setTimeout(arm, 0);

    return () => {
      if (typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(armFrame);
      }
      window.clearTimeout(armFrame);
      observer.disconnect();
    };
  }, [threshold, rootMargin]);

  return { ref, state };
}

export const WORKFLOW_STAGE_COUNT = 4;
export const WORKFLOW_STAGE_HYSTERESIS = 0.012;

/**
 * Derive the active workflow stage from the bounded scroll progress across the
 * How It Works runway. A small hysteresis band around each quarter boundary
 * prevents flicker when a trackpad jitters across a threshold; large jumps
 * (fast scrolling or scroll restoration) always resolve to the raw stage.
 */
export function resolveWorkflowStage(
  progress: number,
  currentStep: number,
  stageCount: number = WORKFLOW_STAGE_COUNT,
  hysteresis: number = WORKFLOW_STAGE_HYSTERESIS,
): number {
  if (!Number.isFinite(stageCount) || stageCount <= 1) return 0;

  const last = stageCount - 1;
  const safeCurrent = Math.max(0, Math.min(last, Math.trunc(currentStep)));
  const safeProgress = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  const raw = Math.min(last, Math.floor(safeProgress * stageCount));

  if (raw === safeCurrent) return safeCurrent;
  if (Math.abs(raw - safeCurrent) > 1) return raw;

  if (raw > safeCurrent) {
    const boundary = (safeCurrent + 1) / stageCount;
    return safeProgress >= boundary + hysteresis ? raw : safeCurrent;
  }

  const boundary = safeCurrent / stageCount;
  return safeProgress <= boundary - hysteresis ? raw : safeCurrent;
}

export interface UseWorkflowScrollStageOptions {
  stageCount?: number;
  desktopMinWidth?: number;
}

/**
 * Scroll-driven workflow storytelling.
 *
 * Desktop (>= desktopMinWidth): the sticky scene is pinned inside a finite
 * runway; the active stage follows the visitor's scroll position and releases
 * naturally after the last chapter. Below desktop the stacked chapters are
 * tracked against a reading line. Manual step selection scrolls to the matching
 * chapter position, so clicks/keyboard never fight the scroll-derived state.
 */
export function useWorkflowScrollStage<
  TRunway extends HTMLElement = HTMLDivElement,
  TStage extends HTMLElement = HTMLDivElement,
  TChapter extends HTMLElement = HTMLElement,
>({
  stageCount = WORKFLOW_STAGE_COUNT,
  desktopMinWidth = 1024,
}: UseWorkflowScrollStageOptions = {}) {
  const runwayRef = useRef<TRunway>(null);
  const stageRef = useRef<TStage>(null);
  const chapterRefs = useRef<Array<TChapter | null>>([]);
  const [activeStep, setActiveStep] = useState(0);
  const activeStepRef = useRef(0);

  const update = useCallback(() => {
    if (typeof window === "undefined") return;
    const current = activeStepRef.current;
    const isDesktop = (window.innerWidth || 0) >= desktopMinWidth;
    let next = current;

    if (isDesktop) {
      const runway = runwayRef.current;
      const stage = stageRef.current;
      if (!runway || !stage) return;

      const runwayRect = runway.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const stageHeight = stage.offsetHeight || stageRect.height || window.innerHeight || 0;
      const travel = runwayRect.height - stageHeight;
      if (travel > 0) {
        const runwayTop = runwayRect.top + window.scrollY;
        const progress = (window.scrollY - runwayTop) / travel;
        next = resolveWorkflowStage(progress, current, stageCount);
      }
    } else {
      const chapters = chapterRefs.current.filter((node): node is TChapter => node !== null);
      if (chapters.length === 0) return;

      const viewport = window.innerHeight || document.documentElement.clientHeight || 0;
      const readingLine = viewport * 0.45;
      let found = 0;
      for (let index = 0; index < chapters.length; index += 1) {
        if (chapters[index].getBoundingClientRect().top <= readingLine) {
          found = index;
        }
      }
      next = Math.max(0, Math.min(stageCount - 1, found));
    }

    if (next !== current) {
      activeStepRef.current = next;
      setActiveStep(next);
    }
  }, [desktopMinWidth, stageCount]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let frameId: number | null = null;
    let timeoutId: number | null = null;
    const run = () => {
      frameId = null;
      timeoutId = null;
      update();
    };
    const schedule = () => {
      if (frameId !== null || timeoutId !== null) return;
      if (typeof window.requestAnimationFrame === "function") {
        frameId = window.requestAnimationFrame(run);
      } else {
        timeoutId = window.setTimeout(run, 16);
      }
    };

    update();
    schedule();

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    window.addEventListener("popstate", schedule);
    window.addEventListener("hashchange", schedule);

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    if (runwayRef.current) resizeObserver?.observe(runwayRef.current);
    if (stageRef.current) resizeObserver?.observe(stageRef.current);
    for (const chapter of chapterRefs.current) {
      if (chapter) resizeObserver?.observe(chapter);
    }

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pageshow", schedule);
      window.removeEventListener("popstate", schedule);
      window.removeEventListener("hashchange", schedule);
      resizeObserver?.disconnect();
      if (frameId !== null && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(frameId);
      }
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    };
  }, [update]);

  const goToStep = useCallback(
    (index: number) => {
      if (typeof window === "undefined") return;
      const safeIndex = Number.isFinite(index) ? Math.trunc(index) : 0;
      const wrapped = ((safeIndex % stageCount) + stageCount) % stageCount;
      const clamped = Math.max(0, Math.min(stageCount - 1, wrapped));
      const reducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const behavior: ScrollBehavior = reducedMotion ? "auto" : "smooth";
      const isDesktop = (window.innerWidth || 0) >= desktopMinWidth;
      let top: number | null = null;

      if (isDesktop) {
        const runway = runwayRef.current;
        const stage = stageRef.current;
        if (!runway || !stage) return;

        const runwayRect = runway.getBoundingClientRect();
        const stageRect = stage.getBoundingClientRect();
        const stageHeight = stage.offsetHeight || stageRect.height || window.innerHeight || 0;
        const travel = Math.max(0, runwayRect.height - stageHeight);
        const runwayTop = runwayRect.top + window.scrollY;
        top = runwayTop + travel * ((clamped + 0.5) / stageCount);
      } else {
        const chapter = chapterRefs.current[clamped];
        if (!chapter) return;

        const rect = chapter.getBoundingClientRect();
        const viewport = window.innerHeight || document.documentElement.clientHeight || 0;
        const offset = Math.max(16, Math.min(80, viewport * 0.08));
        top = rect.top + window.scrollY - offset;
      }

      if (top !== null) {
        window.scrollTo({ top: Math.max(0, top), behavior });
      }
      if (reducedMotion) {
        update();
      }
    },
    [desktopMinWidth, stageCount, update],
  );

  return { runwayRef, stageRef, chapterRefs, activeStep, goToStep };
}

const finePointerQuery = "(hover: hover) and (pointer: fine)";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

/**
 * Restrained pointer depth for desktop product previews. Touch devices and
 * reduced-motion users keep the static composition.
 */
export function useCardTilt<T extends HTMLElement>({
  baseRotateX = 0,
  baseRotateY = 0,
  maxTilt = 1.2,
  maxLift = 3,
  perspective = 1800,
  minWidth = 0,
}: {
  baseRotateX?: number;
  baseRotateY?: number;
  maxTilt?: number;
  maxLift?: number;
  perspective?: number;
  minWidth?: number;
} = {}) {
  const ref = useRef<T>(null);
  const frame = useRef(0);

  useEffect(
    () => () => {
      if (frame.current && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(frame.current);
      }
    },
    [],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<T>) => {
      if (event.pointerType === "touch") return;
      if (minWidth > 0 && (window.innerWidth || 0) < minWidth) return;
      if (typeof window.matchMedia !== "function") return;
      if (
        window.matchMedia(reducedMotionQuery).matches ||
        !window.matchMedia(finePointerQuery).matches
      ) {
        return;
      }
      const element = ref.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));

      if (frame.current && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(frame.current);
      }
      const apply = () => {
        frame.current = 0;
        const rotateX = baseRotateX - y * maxTilt;
        const rotateY = baseRotateY + x * maxTilt;
        const lift = -y * maxLift;
        element.style.transform = `perspective(${perspective}px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, ${lift.toFixed(2)}px, 0)`;
      };
      if (typeof window.requestAnimationFrame === "function") {
        frame.current = window.requestAnimationFrame(apply);
      } else {
        apply();
      }
    },
    [baseRotateX, baseRotateY, maxLift, maxTilt, minWidth, perspective],
  );

  const onPointerLeave = useCallback(() => {
    if (frame.current && typeof window.cancelAnimationFrame === "function") {
      window.cancelAnimationFrame(frame.current);
      frame.current = 0;
    }
    if (ref.current) ref.current.style.transform = "";
  }, []);

  return { ref, onPointerMove, onPointerLeave };
}
