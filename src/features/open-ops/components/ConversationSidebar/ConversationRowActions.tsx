"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { MoreDotsIcon } from "@/components/icons";

export const OPEN_OPS_FOCUS_RING =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export interface ConversationRowActionsProps {
  conversationTitle: string;
  onRename: () => void;
  onDelete: () => void;
  className?: string;
}

/**
 * Accessible per-row menu button (WAI-ARIA menu-button model) used in the
 * history sidebar and the active conversation header.
 */
export const ConversationRowActions: React.FC<ConversationRowActionsProps> = ({
  conversationTitle,
  onRename,
  onDelete,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef<"first" | "last" | null>(null);

  const getItems = (): HTMLElement[] => {
    const menu = menuRef.current;
    if (!menu) return [];
    return Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  };

  const close = (restoreFocus: boolean): void => {
    setOpen(false);
    pendingFocusRef.current = null;
    if (restoreFocus) triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    if (target) {
      const items = getItems();
      const item = target === "first" ? items[0] : items[items.length - 1];
      item?.focus();
    }

    const handlePointerDown = (event: MouseEvent): void => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        close(false);
      }
    };
    const handleGlobalKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") close(true);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [open]);

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (!open) {
      pendingFocusRef.current = event.key === "ArrowDown" ? "first" : "last";
      setOpen(true);
      return;
    }
    const items = getItems();
    const item = event.key === "ArrowDown" ? items[0] : items[items.length - 1];
    item?.focus();
  };

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === "Tab") {
      close(false);
      return;
    }

    const items = getItems();
    if (items.length === 0) return;
    const activeIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | null = null;

    if (event.key === "ArrowDown") {
      nextIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % items.length;
    } else if (event.key === "ArrowUp") {
      nextIndex =
        activeIndex < 0 ? items.length - 1 : (activeIndex - 1 + items.length) % items.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  };

  return (
    <div ref={rootRef} className={["relative shrink-0", className ?? ""].join(" ")}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`More actions for conversation: ${conversationTitle}`}
        title="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((previous) => !previous);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={[
          "inline-flex size-7 items-center justify-center rounded-[8px] text-ink-secondary",
          "transition-colors duration-150 hover:bg-hover hover:text-ink motion-reduce:transition-none",
          OPEN_OPS_FOCUS_RING,
        ].join(" ")}
      >
        <MoreDotsIcon size={16} />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={`Actions for ${conversationTitle}`}
          onKeyDown={handleMenuKeyDown}
          className={[
            "absolute right-0 top-full z-30 mt-1 w-40 rounded-[10px] border border-line bg-elevated p-1",
            "shadow-[var(--dropdown-shadow)]",
          ].join(" ")}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close(false);
              onRename();
            }}
            className={[
              "flex w-full items-center rounded-[7px] px-2.5 py-1.5 text-start text-[12.5px] font-medium",
              "text-ink hover:bg-hover",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            Rename
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close(false);
              onDelete();
            }}
            className={[
              "flex w-full items-center rounded-[7px] px-2.5 py-1.5 text-start text-[12.5px] font-medium",
              "text-critical hover:bg-brand-soft",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
};
