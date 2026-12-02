"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "@/components/icons";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/context/AuthContext";
import { CommandPalette } from "./CommandPalette";
import {
  ASK_OPERIX_ACTION_ID,
  buildPalettePages,
  createAskOperixAction,
  type CommandPaletteEntry,
} from "./command-palette";

/**
 * Header search entry point (UI-D05-VP3-A).
 *
 * The visible control is a **button**, not an input: it opens the modal palette,
 * where the real text field lives. Rendering a text input here that only opened
 * an overlay would give the field two competing focus states (the header chip and
 * the palette input) and make "Escape restores focus" ambiguous.
 *
 * Geometry follows the approved reference's header field (magnifier, placeholder,
 * `Ctrl K` chip) while staying on the shell's existing 38px control grid. Below
 * `lg` the same button collapses to a 38px icon so the compact header cannot
 * collide with Ask Operix, notifications or the profile menu.
 *
 * Search scope is intentionally limited to what `buildPalettePages` can prove:
 * authorized destinations plus, when the shell wires it, the Ask Operix action.
 * See `command-palette.ts` for why a cross-entity search is a separate feature.
 */
export interface HeaderSearchProps {
  onAskOperix?: () => void;
}

export const HeaderSearch = ({ onAskOperix }: HeaderSearchProps) => {
  const { viewer } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const entries = useMemo<CommandPaletteEntry[]>(() => {
    const pages = buildPalettePages(viewer);
    if (!onAskOperix) return pages;

    return [
      ...pages,
      // Kept last: it is an action, and the pages come first in the reference's
      // own ordering. Its handler is the shell's existing one - the palette does
      // not implement a second way to open the assistant.
      createAskOperixAction(APP_STRINGS.search.askOperix, APP_STRINGS.search.askOperixDescription),
    ];
  }, [viewer, onAskOperix]);

  const closeAndRestoreFocus = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent): void => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      if (event.key.toLowerCase() !== "k") return;

      // Both chords are supported; the printed hint stays "Ctrl K" because a
      // platform-detected hint would differ between the server render and the
      // first client paint.
      event.preventDefault();
      setOpen(true);
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const handleSelect = (entry: CommandPaletteEntry): void => {
    setOpen(false);

    if (entry.kind === "action") {
      if (entry.id === ASK_OPERIX_ACTION_ID) onAskOperix?.();
      return;
    }

    // Navigation replaces the page, so focus is not returned to a trigger the
    // user has just left behind.
    if (entry.href) router.push(entry.href);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts="Control+K Meta+K"
        aria-label={APP_STRINGS.search.triggerLabel}
        data-header-search-trigger=""
        className={[
          "inline-flex h-[38px] min-w-0 shrink cursor-pointer items-center gap-2.5 rounded-[9px] border",
          "w-[38px] justify-center lg:w-full lg:justify-start lg:px-3.5",
          "border-line-strong bg-subtle text-ink-secondary dark:border-[#424145] dark:bg-[#171618]",
          "transition-colors duration-150 motion-reduce:transition-none",
          "hover:border-line-strong hover:bg-hover hover:text-ink",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        ].join(" ")}
      >
        <span aria-hidden="true" className="shrink-0">
          <SearchIcon size={16} />
        </span>

        <span
          aria-hidden="true"
          className="hidden min-w-0 flex-1 truncate text-left text-sm lg:block"
        >
          {APP_STRINGS.search.placeholder}
        </span>

        <kbd
          aria-hidden="true"
          className={[
            "hidden shrink-0 rounded-[6px] border border-line bg-elevated px-1.5 py-0.5",
            "text-xs font-medium text-ink-secondary lg:block",
          ].join(" ")}
        >
          {APP_STRINGS.search.shortcut}
        </kbd>
      </button>

      {open && (
        <CommandPalette entries={entries} onSelect={handleSelect} onClose={closeAndRestoreFocus} />
      )}
    </>
  );
};
