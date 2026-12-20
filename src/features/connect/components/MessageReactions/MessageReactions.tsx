import React, { useEffect, useId, useRef, useState } from "react";
import type { ChatReactionSummary } from "../../types/connect.types";
import { CONNECT_FOCUS_RING } from "../ConnectPrimitives/ConnectPrimitives";

/**
 * Reaction controls.
 *
 * Aggregate counts and the viewer's own state come from the REST response. A
 * `reaction:changed` broadcast is viewer-neutral, so it only refreshes counts;
 * the workspace preserves the viewer's own `reactedByViewer` flag separately.
 */

export const REACTION_PALETTE = ["👍", "❤️", "😂", "🎉", "😮", "🙏", "✅", "👀"] as const;

const SmileyIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="size-4"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 14.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8" />
    <path d="M9 9.5h.01M15 9.5h.01" />
  </svg>
);

export interface MessageReactionsProps {
  reactions: ChatReactionSummary[];
  onToggle: (emoji: string, reactedByViewer: boolean) => void;
  disabled?: boolean;
}

export const MessageReactions: React.FC<MessageReactionsProps> = ({
  reactions,
  onToggle,
  disabled = false,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!pickerOpen) return undefined;

    const handlePointerDown = (event: MouseEvent): void => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setPickerOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [pickerOpen]);

  return (
    <div ref={wrapperRef} className="relative mt-1 flex flex-wrap items-center gap-1.5">
      {reactions
        .filter((reaction) => reaction.count > 0)
        .map((reaction) => (
          <button
            key={reaction.emoji}
            type="button"
            aria-pressed={reaction.reactedByViewer}
            aria-label={`${reaction.emoji} ${reaction.count}. ${
              reaction.reactedByViewer ? "Remove your reaction" : "Add your reaction"
            }`}
            disabled={disabled}
            onClick={() => onToggle(reaction.emoji, reaction.reactedByViewer)}
            className={[
              "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] transition-colors",
              reaction.reactedByViewer
                ? "border-[rgba(239,68,68,0.45)] bg-brand-soft text-ink"
                : "border-line bg-subtle text-ink-secondary hover:border-line-strong hover:text-ink",
              CONNECT_FOCUS_RING,
            ].join(" ")}
          >
            <span aria-hidden="true">{reaction.emoji}</span>
            <span className="font-semibold">{reaction.count}</span>
          </button>
        ))}

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setPickerOpen((previous) => !previous)}
        aria-label="Add a reaction"
        aria-expanded={pickerOpen}
        aria-controls={pickerOpen ? panelId : undefined}
        disabled={disabled}
        className={[
          "grid size-6 place-items-center rounded-full border border-line text-ink-muted",
          "hover:border-line-strong hover:text-ink",
          CONNECT_FOCUS_RING,
        ].join(" ")}
      >
        <SmileyIcon />
      </button>

      {pickerOpen && (
        <div
          id={panelId}
          role="group"
          aria-label="Choose a reaction"
          className="absolute bottom-full left-0 z-20 mb-1 flex gap-1 rounded-[10px] border border-line bg-elevated p-1.5 shadow-[var(--dropdown-shadow)]"
        >
          {REACTION_PALETTE.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`React with ${emoji}`}
              onClick={() => {
                setPickerOpen(false);
                onToggle(emoji, false);
              }}
              className={[
                "grid size-7 place-items-center rounded-md text-base hover:bg-hover",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            >
              <span aria-hidden="true">{emoji}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
