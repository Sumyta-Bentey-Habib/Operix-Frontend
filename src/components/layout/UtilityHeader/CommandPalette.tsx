"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";
import { APP_STRINGS } from "@/constants/strings";
import {
  PALETTE_LISTBOX_ID,
  filterPaletteEntries,
  groupPaletteEntries,
  paletteGroupOrder,
  paletteOptionId,
  type CommandPaletteEntry,
} from "./command-palette";

/**
 * Header command palette (UI-D05-VP3-A).
 *
 * A modal dialog that contains one combobox (`role="combobox"` + `listbox"), not
 * a menu: the input keeps DOM focus for the whole session and the active row is
 * announced through `aria-activedescendant`, which is the pattern that keeps a
 * filtered list readable without moving focus into it.
 *
 * The component renders only the entries it is given. It never filters by role
 * itself and never asks the API for anything - authorization is decided once, by
 * `buildPalettePages`, using the same gate as the sidebar. That is why a Member
 * cannot see `Admins` here even though the metadata declares it.
 *
 * There is deliberately no loading or error state: matching happens in memory
 * over a fixed list, so there is no request that could be pending or fail. A
 * spinner would be theatre.
 */
export interface CommandPaletteProps {
  /** Authorized entries, already built for this viewer. */
  entries: CommandPaletteEntry[];
  /** Activate a row: navigate for a page, run the handler for an action. */
  onSelect: (entry: CommandPaletteEntry) => void;
  /** Dismiss. The caller owns focus restoration. */
  onClose: () => void;
}

const CloseIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export const CommandPalette = ({ entries, onSelect, onClose }: CommandPaletteProps) => {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef(new Map<string, HTMLDivElement>());
  const titleId = useId();

  const groupOrder = useMemo(() => paletteGroupOrder(entries), [entries]);
  const results = useMemo(() => filterPaletteEntries(entries, query), [entries, query]);
  const groups = useMemo(() => groupPaletteEntries(results, groupOrder), [results, groupOrder]);
  // One flat list in render order: the keyboard model indexes this, so a row's
  // position and its `aria-activedescendant` id can never disagree.
  const flat = useMemo(() => groups.flatMap((group) => group.entries), [groups]);

  const safeIndex = flat.length === 0 ? -1 : Math.min(activeIndex, flat.length - 1);
  const activeEntry = safeIndex >= 0 ? flat[safeIndex] : null;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!activeEntry) return;
    // Optional call: jsdom has no `scrollIntoView`, and there is nothing to
    // scroll when the whole list already fits.
    optionRefs.current.get(activeEntry.id)?.scrollIntoView?.({ block: "nearest" });
  }, [activeEntry]);

  const moveTo = useCallback(
    (next: number) => {
      if (flat.length === 0) return;
      setActiveIndex(((next % flat.length) + flat.length) % flat.length);
    },
    [flat.length],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key === "Tab") {
      // The dialog has exactly two tabbable controls, so Tab cycles between them
      // instead of escaping into the inert page behind the scrim.
      const focusables: HTMLElement[] = [inputRef.current, closeRef.current].filter(
        (node): node is HTMLInputElement | HTMLButtonElement => node !== null,
      );
      if (focusables.length === 0) return;
      event.preventDefault();
      const current = focusables.indexOf(document.activeElement as HTMLElement);
      const step = event.shiftKey ? -1 : 1;
      const next = current < 0 ? 0 : (current + step + focusables.length) % focusables.length;
      focusables[next]?.focus();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveTo(safeIndex + 1);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveTo(safeIndex - 1);
      return;
    }

    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (event.key === "End") {
      event.preventDefault();
      if (flat.length > 0) setActiveIndex(flat.length - 1);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (activeEntry) onSelect(activeEntry);
    }
  };

  const palette = (
    <div
      // The scrim closes on a real pointer press only; `click` would also fire
      // when a drag that started inside the panel ended out here.
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] flex items-start justify-center bg-neutral-950/50 px-3 pt-[10vh] pb-6 sm:pt-[12vh]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleKeyDown}
        data-command-palette=""
        className={[
          "flex w-full min-w-0 max-w-[34rem] flex-col overflow-hidden rounded-2xl",
          "border border-line bg-elevated text-ink",
          "shadow-[0_24px_64px_rgba(0,0,0,0.45)]",
        ].join(" ")}
      >
        <h2 id={titleId} className="sr-only">
          {APP_STRINGS.search.dialogTitle}
        </h2>

        <div className="flex items-center gap-2.5 border-b border-line px-3.5 py-3">
          <span aria-hidden="true" className="shrink-0 text-ink-muted">
            <SearchIcon size={16} />
          </span>

          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={PALETTE_LISTBOX_ID}
            aria-activedescendant={activeEntry ? paletteOptionId(activeEntry.id) : undefined}
            aria-autocomplete="list"
            aria-labelledby={titleId}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              // Reset the active row with the query: a narrowing list must not
              // keep a highlight on a row that no longer exists, and doing it
              // here keeps the reset in the same render as the new query.
              setActiveIndex(0);
            }}
            placeholder={APP_STRINGS.search.placeholder}
            data-command-palette-input=""
            className={[
              "min-w-0 flex-1 border-0 bg-transparent text-[0.9rem] font-medium text-ink",
              "p-0 outline-none placeholder:font-normal placeholder:text-ink-muted",
            ].join(" ")}
          />

          <kbd
            className={[
              "hidden shrink-0 rounded-[6px] border border-line bg-subtle px-1.5 py-0.5",
              "text-[0.62rem] font-bold tracking-[0.04em] text-ink-muted sm:block",
            ].join(" ")}
          >
            Esc
          </kbd>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={APP_STRINGS.search.closeLabel}
            data-command-palette-close=""
            className={[
              "inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md",
              "text-ink-muted transition-colors duration-150 motion-reduce:transition-none",
              "hover:bg-hover hover:text-ink",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            ].join(" ")}
          >
            <CloseIcon />
          </button>
        </div>

        {query.trim().length === 0 && (
          <p className="m-0 border-b border-line-subtle px-3.5 py-2 text-[0.7rem] leading-[1.45] text-ink-muted">
            {APP_STRINGS.search.scope}
          </p>
        )}

        <div
          id={PALETTE_LISTBOX_ID}
          role="listbox"
          aria-labelledby={titleId}
          data-command-palette-listbox=""
          className="max-h-[min(24rem,52vh)] min-h-0 overflow-y-auto overscroll-contain p-1.5"
        >
          {flat.length === 0 ? (
            <div
              data-command-palette-empty=""
              className="flex flex-col gap-1 px-2.5 py-6 text-center"
            >
              <p className="m-0 text-[0.82rem] font-semibold text-ink">
                {APP_STRINGS.search.noResultsTitle(query.trim())}
              </p>
              <p className="m-0 text-[0.74rem] leading-[1.45] text-ink-secondary">
                {APP_STRINGS.search.noResultsHint}
              </p>
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.label} role="group" aria-label={group.label}>
                <p
                  aria-hidden="true"
                  className="m-0 px-2.5 pt-2 pb-1 text-[0.62rem] font-bold uppercase tracking-[0.08em] text-ink-muted"
                >
                  {group.label}
                </p>

                {group.entries.map((entry) => {
                  const isActive = activeEntry?.id === entry.id;
                  const index = flat.indexOf(entry);

                  return (
                    <div
                      key={entry.id}
                      ref={(node) => {
                        if (node) optionRefs.current.set(entry.id, node);
                        else optionRefs.current.delete(entry.id);
                      }}
                      role="option"
                      id={paletteOptionId(entry.id)}
                      aria-selected={isActive}
                      data-command-palette-option={entry.id}
                      data-command-palette-kind={entry.kind}
                      data-command-palette-active={isActive ? "true" : "false"}
                      // The combobox owns focus, so the row is activated by the
                      // input's Enter handler; this only tracks the pointer.
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => onSelect(entry)}
                      className={[
                        "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2",
                        "transition-colors duration-100 motion-reduce:transition-none",
                        isActive ? "bg-hover" : "bg-transparent",
                      ].join(" ")}
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[0.85rem] font-semibold text-ink">
                          {entry.label}
                        </span>
                        {entry.description && (
                          <span className="truncate text-[0.72rem] text-ink-secondary">
                            {entry.description}
                          </span>
                        )}
                      </span>

                      {isActive && (
                        <span aria-hidden="true" className="shrink-0 text-ink-muted">
                          <ArrowRightIcon size={14} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-3.5 py-2">
          <span
            data-command-palette-count=""
            className="text-[0.68rem] font-semibold tabular-nums text-ink-secondary"
          >
            {APP_STRINGS.search.resultCount(flat.length)}
          </span>
          <span className="hidden text-[0.66rem] text-ink-muted sm:block">
            {APP_STRINGS.search.keyboardHints}
          </span>
        </div>
      </div>
    </div>
  );

  // Portalled to `document.body` so the sticky header's stacking context can
  // never clip the panel. The palette only exists when it is open, which is
  // always after the client has mounted.
  return typeof document === "undefined" ? null : createPortal(palette, document.body);
};
