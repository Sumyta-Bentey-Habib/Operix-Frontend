"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDownIcon } from "@/components/icons/ChevronDownIcon";

/**
 * Operix Glide Select.
 *
 * Adapted from the ReactBits Glide Select TS + Tailwind source
 * (https://reactbits.dev/micro/glide-select, `GlideSelect-TS-TW`) into the
 * Operix icon set and semantic tokens. The HugeIcons dependency is not added:
 * the trigger chevron and option tick are local Operix SVGs.
 *
 * Deliberate integration changes over the source:
 * - the listbox is portalled to `document.body` and positioned `fixed` against
 *   the trigger rectangle, so a toolbar, card, table or dialog with `overflow`
 *   cannot clip it and the menu always layers above modal backdrops;
 * - vertical placement flips when needed and the panel clamps inside the
 *   viewport on short or narrow screens;
 * - the menu pops out of the trigger corner on open and pops back on close
 *   (pointer/toggle/outside dismiss) with the official cubic-bezier timing;
 * - the highlight pill glides between rows on pointer movement and jumps
 *   instantly on keyboard navigation, matching the ReactBits interaction;
 * - the menu is a controlled combobox/listbox: focus stays on the trigger,
 *   `aria-activedescendant` tracks the highlighted row, Escape/outside click
 *   close without stealing focus, and the highlighted row scrolls into view
 *   inside the listbox without scrolling the page;
 * - long option lists (for example the 60-minute control) scroll inside a
 *   bounded surface;
 * - colours come from Tailwind semantic tokens (`bg-elevated`, `text-ink`,
 *   `border-line`, red `text-brand`) instead of hardcoded hex props.
 */

export interface GlideSelectOption {
  value: string;
  label: ReactNode;
  /** Plain text used for typeahead; defaults to a string label or the value. */
  textValue?: string;
  tag?: string;
  disabled?: boolean;
}

export type GlideSelectSize = "xs" | "sm" | "md" | "auto";
export type GlideSelectVariant = "elevated" | "field" | "plain";

export interface GlideSelectProps {
  options: Array<string | GlideSelectOption>;
  /** Controlled value. Omit to let the component own the value. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, option: GlideSelectOption) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Highlights the closed trigger like the other active Activity filters. */
  active?: boolean;
  size?: GlideSelectSize;
  /** Surface treatment. `elevated` is the default toolbar/Activity chip. */
  variant?: GlideSelectVariant;
  id?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  leadingIcon?: ReactNode;
  /** Hides the trigger chevron when a surrounding field already renders one. */
  hideChevron?: boolean;
  className?: string;
  triggerClassName?: string;
  align?: "left" | "right";
  placement?: "top" | "bottom";
  menuWidth?: number;
  maxMenuHeight?: number;
  /** Extra data-* attributes forwarded to the trigger button. */
  triggerDataAttributes?: Record<string, string | undefined>;
}

type Phase = "closed" | "open" | "closing";

const ROW_HEIGHT = 32;
const ROW_GAP = 1;
const ROW_STEP = ROW_HEIGHT + ROW_GAP;
const MENU_GAP = 6;
const VIEWPORT_GUTTER = 8;
const POP_CLOSE_MS = 120;

const TRIGGER_SIZE: Record<Exclude<GlideSelectSize, "auto">, string> = {
  xs: "h-7 w-[30px] justify-center rounded-[8px] px-0 text-center text-[11px] font-medium tabular-nums",
  sm: "h-7 justify-between gap-0.5 rounded-[8px] px-1.5 text-[11px] font-medium",
  md: "h-10 justify-between gap-2 rounded-[12px] px-3 text-[12px] font-medium",
};

const normalizeOption = (option: string | GlideSelectOption): GlideSelectOption =>
  typeof option === "string" ? { value: option, label: option } : option;

const getOptionText = (option: GlideSelectOption): string => {
  if (typeof option.textValue === "string") return option.textValue;
  if (typeof option.label === "string" || typeof option.label === "number") {
    return String(option.label);
  }
  return option.value;
};

const isEnabled = (option: GlideSelectOption): boolean => !option.disabled;

const stepEnabled = (items: GlideSelectOption[], from: number, delta: 1 | -1): number => {
  const count = items.length;
  if (count === 0) return from;
  for (let step = 1; step <= count; step += 1) {
    const index = (((from + step * delta) % count) + count) % count;
    if (isEnabled(items[index])) return index;
  }
  return from;
};

const firstEnabledIndex = (items: GlideSelectOption[]): number =>
  items.findIndex((item) => isEnabled(item));

const lastEnabledIndex = (items: GlideSelectOption[]): number => {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (isEnabled(items[index])) return index;
  }
  return -1;
};

const typeaheadIndex = (items: GlideSelectOption[], from: number, character: string): number => {
  const needle = character.toLowerCase();
  const count = items.length;
  for (let step = 1; step <= count; step += 1) {
    const index = (from + step) % count;
    const option = items[index];
    if (isEnabled(option) && getOptionText(option).toLowerCase().startsWith(needle)) return index;
  }
  return from;
};

const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const cn = (...values: Array<string | false | null | undefined>): string =>
  values.filter(Boolean).join(" ");

const TickIcon = ({ size = 14 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12.5 10 17.5 19 7" />
  </svg>
);

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  side: "top" | "bottom";
  listMaxHeight: number;
  panelMaxHeight?: number;
}

export function GlideSelect({
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "Select…",
  disabled = false,
  active = false,
  size = "md",
  variant = "elevated",
  id,
  ariaLabel = "Select",
  ariaDescribedBy,
  leadingIcon,
  hideChevron = false,
  className,
  triggerClassName,
  align = "left",
  placement = "bottom",
  menuWidth = 176,
  maxMenuHeight = 240,
  triggerDataAttributes,
}: GlideSelectProps) {
  const items = options.map(normalizeOption);
  const [innerValue, setInnerValue] = useState(defaultValue ?? "");
  const current = value !== undefined ? value : innerValue;
  const selectedIndex = items.findIndex((item) => item.value === current);
  const selectedOption = selectedIndex >= 0 ? items[selectedIndex] : null;

  const [phase, setPhase] = useState<Phase>("closed");
  const [shown, setShown] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [anchorWidth, setAnchorWidth] = useState(0);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const [previousDisabled, setPreviousDisabled] = useState(disabled);
  const [previousOptionCount, setPreviousOptionCount] = useState(items.length);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLSpanElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const instantGlide = useRef(false);
  const baseId = useId().replace(/:/g, "");
  const listId = `${baseId}-list`;

  const isOpen = phase === "open";

  const clearCloseTimer = () => {
    if (closeTimer.current !== undefined) {
      clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
  };

  const close = useCallback((mode: "instant" | "pop" = "pop") => {
    clearCloseTimer();
    setActiveIndex(null);
    setShown(false);
    if (mode === "instant") {
      setPhase("closed");
      setPosition(null);
      return;
    }
    setPhase("closing");
    closeTimer.current = setTimeout(() => {
      closeTimer.current = undefined;
      setPhase("closed");
      setPosition(null);
    }, POP_CLOSE_MS);
  }, []);

  const openMenu = useCallback(
    (viaKeyboard: boolean) => {
      if (disabled || items.length === 0) return;
      const first = firstEnabledIndex(items);
      if (first < 0) return;
      clearCloseTimer();
      const anchorRect = triggerRef.current?.getBoundingClientRect();
      const selectedIsEnabled = selectedIndex >= 0 && isEnabled(items[selectedIndex]);
      instantGlide.current = viaKeyboard;
      setAnchorWidth(anchorRect?.width ?? 0);
      setPosition(null);
      setShown(false);
      setActiveIndex(
        selectedIsEnabled
          ? selectedIndex
          : viaKeyboard
            ? first
            : selectedIndex >= 0
              ? selectedIndex
              : null,
      );
      setPhase("open");
    },
    [disabled, items, selectedIndex],
  );

  const pick = (index: number, viaKeyboard: boolean) => {
    const option = items[index];
    if (!option || option.disabled) {
      close(viaKeyboard ? "instant" : "pop");
      return;
    }
    if (option.value !== current) {
      if (value === undefined) setInnerValue(option.value);
      onChange?.(option.value, option);
    }
    close(viaKeyboard ? "instant" : "pop");
    triggerRef.current?.focus({ preventScroll: true });
  };

  // React's "adjust state when a prop changes" pattern: a disabled control
  // cannot keep an open portal, and emptying the option list must not leave a
  // stale menu behind.
  if (disabled !== previousDisabled || items.length !== previousOptionCount) {
    setPreviousDisabled(disabled);
    setPreviousOptionCount(items.length);
    if ((disabled || items.length === 0) && phase !== "closed") {
      setActiveIndex(null);
      setShown(false);
      setPhase("closed");
      setPosition(null);
    }
  }

  useEffect(() => () => clearCloseTimer(), []);

  useLayoutEffect(() => {
    if (phase !== "open") return;
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;

    const place = () => {
      const anchor = trigger.getBoundingClientRect();
      const width = Math.min(
        Math.max(menuWidth, anchor.width),
        Math.max(80, window.innerWidth - VIEWPORT_GUTTER * 2),
      );
      const list = listRef.current;
      // Measure the full list height before applying a short-viewport cap.
      panel.style.maxHeight = "";
      panel.style.width = `${width}px`;
      if (list) list.style.maxHeight = `${maxMenuHeight}px`;
      const surface = panel.getBoundingClientRect();
      // `offsetHeight` is the untransformed panel height; `getBoundingClientRect`
      // would include the initial `scale-95` mount transition and overshoot.
      const height = panel.offsetHeight || surface.height;
      const spaceBelow = window.innerHeight - VIEWPORT_GUTTER - (anchor.bottom + MENU_GAP);
      const spaceAbove = anchor.top - MENU_GAP - VIEWPORT_GUTTER;
      const fitsBelow = spaceBelow >= height;
      const fitsAbove = spaceAbove >= height;

      let resolvedSide: "top" | "bottom" = placement;
      if (placement === "bottom" && !fitsBelow && fitsAbove) resolvedSide = "top";
      if (placement === "top" && !fitsAbove && fitsBelow) resolvedSide = "bottom";
      if (!fitsBelow && !fitsAbove) {
        resolvedSide = spaceBelow >= spaceAbove ? "bottom" : "top";
      }

      const available = Math.max(0, resolvedSide === "bottom" ? spaceBelow : spaceAbove);
      const constrained = available < height;
      // p-1 (8px) + 1px border on each side = 10px of panel chrome.
      const listMaxHeight = constrained ? Math.max(48, available - 10) : maxMenuHeight;
      const panelHeight = constrained ? listMaxHeight + 10 : height;
      const panelMaxHeight = constrained ? panelHeight : undefined;

      const rawTop =
        resolvedSide === "bottom" ? anchor.bottom + MENU_GAP : anchor.top - MENU_GAP - panelHeight;
      const maxTop = Math.max(VIEWPORT_GUTTER, window.innerHeight - panelHeight - VIEWPORT_GUTTER);
      const top = Math.min(Math.max(VIEWPORT_GUTTER, rawTop), maxTop);

      const rawLeft = align === "right" ? anchor.right - width : anchor.left;
      const maxLeft = Math.max(VIEWPORT_GUTTER, window.innerWidth - width - VIEWPORT_GUTTER);
      const left = Math.min(Math.max(VIEWPORT_GUTTER, rawLeft), maxLeft);

      setPosition({ top, left, width, side: resolvedSide, listMaxHeight, panelMaxHeight });
    };

    place();

    const onViewportChange = (event: Event) => {
      if (event.type === "scroll") {
        const target = event.target;
        if (target instanceof Node && panel.contains(target)) return;
      }
      place();
    };
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [align, maxMenuHeight, menuWidth, phase, placement]);

  // Once the positioned panel is committed (visible, at its final coordinates),
  // force the closed style to be computed, then switch to open so the pop
  // transition runs from the trigger corner instead of snapping on mount.
  useLayoutEffect(() => {
    if (phase !== "open" || !position || shown) return;
    const panel = panelRef.current;
    if (!panel) return;
    panel.dataset.state = "closed";
    void panel.offsetHeight;
    panel.dataset.state = "open";
    setShown(true);
  }, [phase, position, shown]);

  useLayoutEffect(() => {
    const pill = highlightRef.current;
    if (!pill || phase === "closed") return;
    if (!shown || activeIndex === null) {
      pill.style.opacity = "0";
      return;
    }
    const jump = instantGlide.current || pill.style.opacity !== "1";
    if (jump) {
      pill.style.transition = prefersReducedMotion()
        ? `opacity 150ms ease`
        : `transform 0ms, opacity 150ms ease`;
    } else {
      pill.style.transition = "";
    }
    pill.style.transform = `translateY(${activeIndex * ROW_STEP}px)`;
    pill.style.opacity = "1";
    instantGlide.current = false;
  }, [activeIndex, phase, shown]);

  useEffect(() => {
    if (phase !== "open") return;
    // Capture Escape before dialog-level bubble listeners (for example Modal's
    // document keydown handler) so dismissing the menu never closes the host
    // dialog underneath it.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      close("instant");
      triggerRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [close, phase]);

  useEffect(() => {
    if (phase !== "open") return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      close("pop");
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [close, phase]);

  useEffect(() => {
    if (phase === "closed" || activeIndex === null) return;
    const list = listRef.current;
    const option = optionRefs.current[activeIndex];
    if (!list || !option) return;
    const optionTop = option.offsetTop;
    const optionBottom = optionTop + ROW_HEIGHT;
    if (optionTop < list.scrollTop) {
      list.scrollTop = optionTop;
    } else if (optionBottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = optionBottom - list.clientHeight;
    }
  }, [activeIndex, phase]);

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const key = event.key;
    const count = items.length;
    if (count === 0) return;

    if (phase !== "open") {
      if (key === "Enter" || key === " " || key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        openMenu(true);
      }
      return;
    }

    const selectedIsEnabled = selectedIndex >= 0 && isEnabled(items[selectedIndex]);
    const fallback = selectedIsEnabled
      ? selectedIndex
      : firstEnabledIndex(items) >= 0
        ? firstEnabledIndex(items)
        : 0;
    const currentActive = activeIndex ?? fallback;

    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      const delta = key === "ArrowDown" ? 1 : -1;
      const next = activeIndex === null ? currentActive : stepEnabled(items, currentActive, delta);
      setActiveIndex(next);
      return;
    }

    if (key === "Home" || key === "End") {
      event.preventDefault();
      const edge = key === "Home" ? firstEnabledIndex(items) : lastEnabledIndex(items);
      if (edge >= 0) setActiveIndex(edge);
      return;
    }

    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (isEnabled(items[currentActive])) pick(currentActive, true);
      return;
    }

    if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close("instant");
      triggerRef.current?.focus({ preventScroll: true });
      return;
    }

    if (key === "Tab") {
      close("instant");
      return;
    }

    if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      setActiveIndex(typeaheadIndex(items, currentActive, key));
    }
  };

  const triggerSurfaceClass =
    variant === "plain"
      ? isOpen || active
        ? "border-transparent bg-hover"
        : "border-transparent bg-transparent hover:bg-hover"
      : variant === "field"
        ? isOpen || active
          ? "border-brand/55 bg-field"
          : "border-line bg-field hover:border-line-strong hover:bg-hover"
        : isOpen || active
          ? "border-brand/45 bg-brand-soft/60 dark:border-brand/45 dark:bg-brand-soft/30"
          : "border-line bg-elevated hover:border-line-strong hover:bg-hover";

  const originClass =
    position?.side === "top"
      ? align === "right"
        ? "origin-bottom-right"
        : "origin-bottom-left"
      : align === "right"
        ? "origin-top-right"
        : "origin-top-left";

  const ariaActiveDescendant =
    isOpen && shown && activeIndex !== null ? `${baseId}-${activeIndex}` : undefined;

  return (
    <div
      ref={rootRef}
      data-glide-select=""
      data-disabled={disabled ? "" : undefined}
      data-size={size}
      data-variant={variant}
      className={cn("relative inline-block min-w-0 align-middle", className)}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={phase !== "closed" ? listId : undefined}
        aria-activedescendant={ariaActiveDescendant}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        data-active={active ? "" : undefined}
        data-glide-select-trigger=""
        {...triggerDataAttributes}
        onClick={() => {
          if (isOpen) close("pop");
          else openMenu(false);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          "m-0 inline-flex min-w-0 cursor-pointer touch-manipulation items-center border leading-none select-none",
          size !== "auto" ? "font-medium" : "",
          "enabled:active:scale-[0.97] motion-reduce:enabled:active:scale-100",
          "transition-[background-color,border-color,color,scale] duration-150 motion-reduce:transition-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]",
          "disabled:cursor-not-allowed disabled:opacity-55",
          size === "auto" ? "justify-between gap-2" : TRIGGER_SIZE[size],
          triggerSurfaceClass,
          triggerClassName,
        )}
      >
        {leadingIcon ? (
          <span aria-hidden="true" className="inline-flex shrink-0 text-ink-muted">
            {leadingIcon}
          </span>
        ) : null}
        <span
          data-glide-select-value=""
          className={cn(
            "min-w-0 flex-1 truncate",
            size === "xs" ? "text-center" : "text-left",
            selectedOption ? "" : "text-ink-muted",
          )}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        {size !== "xs" && !hideChevron ? (
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex shrink-0 text-ink-muted transition-transform duration-200 motion-reduce:transition-none",
              isOpen ? "rotate-180" : "",
            )}
          >
            <ChevronDownIcon size={14} />
          </span>
        ) : null}
      </button>

      {phase !== "closed" && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={panelRef}
              data-glide-select-menu=""
              data-state={shown ? "open" : "closed"}
              data-side={position?.side ?? placement}
              data-align={align}
              aria-hidden={!shown}
              style={{
                top: position?.top ?? 0,
                left: position?.left ?? 0,
                width: position?.width ?? Math.max(menuWidth, anchorWidth),
                maxHeight: position?.panelMaxHeight,
                visibility: position ? "visible" : "hidden",
              }}
              className={cn(
                "fixed z-[1300] min-w-0 scale-95 rounded-[12px] border border-line bg-elevated p-1 text-ink opacity-0",
                "shadow-[0_16px_40px_-12px_rgba(0,0,0,0.5)]",
                "max-w-[calc(100vw-1rem)]",
                "transition-[opacity,scale] duration-[180ms] ease-[cubic-bezier(0.23,1,0.32,1)]",
                "data-[state=open]:scale-100 data-[state=open]:opacity-100",
                "data-[state=closed]:pointer-events-none data-[state=closed]:duration-[120ms]",
                "motion-reduce:scale-100 motion-reduce:transition-[opacity] motion-reduce:duration-150",
                originClass,
              )}
            >
              <div
                ref={listRef}
                id={listId}
                role="listbox"
                aria-label={ariaLabel}
                className="relative grid touch-pan-y gap-px overflow-y-auto overscroll-contain"
                style={{ maxHeight: position?.listMaxHeight ?? maxMenuHeight }}
              >
                <span
                  ref={highlightRef}
                  aria-hidden="true"
                  data-glide-select-highlight=""
                  style={{ transform: "translateY(0px)", opacity: 0 }}
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-0 h-8 rounded-[8px] bg-hover",
                    "transition-[transform,opacity] duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)]",
                    "motion-reduce:transition-[opacity] motion-reduce:duration-150",
                  )}
                />
                {items.map((item, index) => {
                  const isSelected = index === selectedIndex;
                  return (
                    <div
                      key={`${item.value}-${index}`}
                      ref={(node) => {
                        optionRefs.current[index] = node;
                      }}
                      id={`${baseId}-${index}`}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={item.disabled ? "true" : undefined}
                      aria-label={getOptionText(item)}
                      data-index={index}
                      data-value={item.value}
                      onPointerEnter={() => {
                        if (!item.disabled) setActiveIndex(index);
                      }}
                      onClick={() => {
                        if (item.disabled) return;
                        pick(index, false);
                      }}
                      className={cn(
                        "relative z-[1] flex h-8 cursor-pointer items-center gap-2 rounded-[8px] px-2.5 text-left text-[12px] leading-none select-none",
                        "transition-colors duration-150 motion-reduce:transition-none hover:text-ink",
                        item.disabled
                          ? "cursor-not-allowed text-ink-muted opacity-45"
                          : isSelected
                            ? "font-semibold text-ink"
                            : "font-medium text-ink-secondary",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.tag ? (
                        <span className="shrink-0 rounded-[5px] bg-subtle px-1.5 py-0.5 text-[10px] leading-[1.2] text-ink-muted">
                          {item.tag}
                        </span>
                      ) : null}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-flex shrink-0 text-brand",
                          isSelected ? "visible" : "invisible",
                        )}
                      >
                        <TickIcon size={14} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
