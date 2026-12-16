"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "./calendar-surface";

export interface CalendarPopoverApi {
  close: () => void;
}

export interface CalendarPopoverProps {
  /** Accessible name of the popover surface (`role="dialog"`). */
  label: string;
  /** Accessible name of the trigger; defaults to `label`. */
  triggerLabel?: string;
  triggerContent: ReactNode;
  children: (api: CalendarPopoverApi) => ReactNode;
  triggerClassName?: string;
  panelClassName?: string;
  /** Which trigger edge the panel prefers to align with. */
  align?: "start" | "end";
  disabled?: boolean;
  /**
   * When neither below nor above the trigger can fit the full panel (short
   * viewport or zoomed browser), constrain the panel to the larger free side
   * and scroll it internally so it never covers its own trigger. Default
   * behaviour for existing Dashboard/KPI calendars is unchanged.
   */
  keepTriggerVisible?: boolean;
}

/**
 * UI-CAL-S1 - anchored, non-modal popover for the calendar family.
 *
 * Behaviour mirrors the SmoothUI Popover contract without pulling a second
 * positioning/animation dependency into the app:
 *
 * - anchored to the real trigger rectangle, portalled to `document.body` so no
 *   panel or `overflow` container can clip it;
 * - flips above the trigger when there is no room below and clamps inside the
 *   viewport on narrow screens;
 * - Enter/Space open (native button), Escape closes and restores focus to the
 *   trigger, outside pointer-down closes without stealing focus;
 * - repositions on resize and on any scroll container;
 * - reduced motion is honoured through `motion-reduce:*` utilities.
 */
export function CalendarPopover({
  label,
  triggerLabel,
  triggerContent,
  children,
  triggerClassName,
  panelClassName,
  align = "start",
  disabled = false,
  keepTriggerVisible = false,
}: CalendarPopoverProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    maxHeight?: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const everOpenedRef = useRef(false);

  const close = useCallback(() => {
    setOpen(false);
    setPosition(null);
  }, []);

  // Returning focus after a close is an external-system update, so it belongs in
  // an effect. It only fires on an open -> closed transition, and only when the
  // browser dropped focus to the document (for example because the panel that
  // owned it unmounted). A click on another control keeps that control's focus.
  useEffect(() => {
    if (open) {
      everOpenedRef.current = true;
      return;
    }
    if (!everOpenedRef.current) return;
    everOpenedRef.current = false;
    const active = document.activeElement;
    if (active === null || active === document.body) {
      triggerRef.current?.focus();
    }
  }, [open]);

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;

    const anchor = trigger.getBoundingClientRect();
    const surface = panel.getBoundingClientRect();
    const gutter = 8;
    const preferredLeft = align === "end" ? anchor.right - surface.width : anchor.left;
    const maxLeft = Math.max(gutter, window.innerWidth - surface.width - gutter);
    const left = Math.min(Math.max(gutter, preferredLeft), maxLeft);

    const below = anchor.bottom + 6;
    const above = anchor.top - surface.height - 6;
    const fitsBelow = below + surface.height <= window.innerHeight - gutter;
    const fitsAbove = above >= gutter;

    if (keepTriggerVisible && !fitsBelow && !fitsAbove) {
      const spaceBelow = Math.max(0, window.innerHeight - anchor.bottom - 6 - gutter);
      const spaceAbove = Math.max(0, anchor.top - 6 - gutter);
      const placeBelow = spaceBelow >= spaceAbove;
      const available = Math.max(80, placeBelow ? spaceBelow : spaceAbove);
      const constrainedHeight = Math.min(surface.height, available);
      const constrainedTop = placeBelow
        ? anchor.bottom + 6
        : Math.max(gutter, anchor.top - 6 - constrainedHeight);
      setPosition({
        top: constrainedTop,
        left,
        maxHeight: constrainedHeight < surface.height ? constrainedHeight : undefined,
      });
      return;
    }

    const top =
      fitsBelow || !fitsAbove
        ? Math.min(below, Math.max(gutter, window.innerHeight - surface.height - gutter))
        : above;

    setPosition({ top, left });
  }, [align, keepTriggerVisible]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const onViewportChange = () => place();
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      close();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Capture phase + stopPropagation so a surrounding dialog (the KPI target
      // form) does not also close on the same key press.
      event.stopPropagation();
      close();
      triggerRef.current?.focus();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open, close]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={triggerLabel ?? label}
        onClick={() => (open ? close() : setOpen(true))}
        className={triggerClassName}
      >
        {triggerContent}
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={panelRef}
              id={panelId}
              role="dialog"
              aria-label={label}
              data-smooth-calendar-popover=""
              style={{
                top: position?.top ?? 0,
                left: position?.left ?? 0,
                maxHeight: position?.maxHeight,
                visibility: position ? "visible" : "hidden",
              }}
              className={cn(
                "fixed z-[80] max-w-[calc(100vw-1rem)] transition-opacity duration-100 motion-reduce:transition-none",
                position?.maxHeight ? "overflow-y-auto overscroll-contain" : "",
                panelClassName,
              )}
            >
              {children({ close })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
