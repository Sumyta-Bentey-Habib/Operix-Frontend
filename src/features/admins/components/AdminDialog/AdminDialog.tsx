"use client";

import { ReactNode, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export interface AdminDialogProps {
  open: boolean;
  title: string;
  description?: string;
  icon: ReactNode;
  widthClassName?: string;
  pending?: boolean;
  onClose: () => void;
  children: ReactNode;
  bodyClassName?: string;
}

/**
 * Page-local Admin dialog shell.
 *
 * The shared `Modal` is fixed at 560px through its CSS Module, and the Approved
 * Edit Admin reference is a 905px two-column workspace. This shell keeps the
 * same accessibility contract - dialog semantics, focus trap, Escape, backdrop
 * dismissal, focus restoration and body-scroll lock - in Tailwind utilities in
 * TSX, so no CSS Module is added or edited.
 */
export function AdminDialog({
  open,
  title,
  description,
  icon,
  widthClassName = "max-w-[560px]",
  pending = false,
  onClose,
  children,
  bodyClassName = "p-5 sm:p-6",
}: AdminDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const preferred = dialog.querySelector<HTMLElement>("[data-autofocus]");
    const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    (preferred ?? focusables[0] ?? dialog).focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      const previous = previousFocusRef.current;
      previousFocusRef.current = null;
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!pending) onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement;
      const inside = active instanceof Node && dialog.contains(active);

      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, pending]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-3 backdrop-blur-sm sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
        className={`relative flex max-h-[min(92vh,780px)] w-full ${widthClassName} flex-col overflow-hidden rounded-[18px] border border-line bg-elevated shadow-[0_24px_80px_rgba(0,0,0,0.55)] outline-none`}
      >
        <header className="relative flex items-start gap-3 overflow-hidden border-b border-line-subtle px-5 py-4 sm:px-6 sm:py-5">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-0 h-40 w-2/3 rounded-full bg-brand/15 blur-3xl"
          />
          <span
            aria-hidden="true"
            className="relative grid size-11 shrink-0 place-items-center rounded-[12px] border border-brand/30 bg-brand/10 text-brand"
          >
            {icon}
          </span>
          <div className="relative min-w-0 flex-1">
            <h2
              id={titleId}
              className="text-xl leading-tight font-bold text-balance text-ink sm:text-2xl"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="mt-1 text-[12px] leading-relaxed text-pretty text-ink-secondary"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Close dialog"
            className="relative grid size-10 shrink-0 place-items-center rounded-[10px] border border-line bg-subtle text-lg text-ink-secondary transition-colors hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            ✕
          </button>
        </header>
        <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClassName}`}>{children}</div>
      </section>
    </div>,
    document.body,
  );
}
