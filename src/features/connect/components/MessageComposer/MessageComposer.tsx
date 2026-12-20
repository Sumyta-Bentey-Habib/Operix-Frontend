import React, { useEffect, useId, useRef, useState } from "react";
import { PlusIcon } from "@/components/icons";
import {
  CONNECT_FOCUS_RING,
  ConnectIconButton,
  ConnectUnavailableControl,
} from "../ConnectPrimitives/ConnectPrimitives";
import { REACTION_PALETTE } from "../MessageReactions/MessageReactions";

export const CONNECT_MESSAGE_MAX_LENGTH = 4_000;

export interface MessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  disabled: boolean;
  disabledReason?: string;
  placeholder: string;
  sending: boolean;
}

export const MessageComposer: React.FC<MessageComposerProps> = ({
  value,
  onChange,
  onSend,
  onTypingStart,
  onTypingStop,
  disabled,
  disabledReason,
  placeholder,
  sending,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingIdleRef = useRef<number | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const emojiPanelId = useId();

  // Auto-grow up to a bounded height so the transcript keeps most of the panel.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 132)}px`;
  }, [value]);

  useEffect(
    () => () => {
      if (typingIdleRef.current !== null) window.clearTimeout(typingIdleRef.current);
    },
    [],
  );

  const stopTypingSoon = (): void => {
    if (typingIdleRef.current !== null) window.clearTimeout(typingIdleRef.current);
    typingIdleRef.current = window.setTimeout(() => {
      typingIdleRef.current = null;
      onTypingStop();
    }, 2_500);
  };

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>): void => {
    const next = event.target.value.slice(0, CONNECT_MESSAGE_MAX_LENGTH);
    onChange(next);

    if (next.trim().length === 0) {
      onTypingStop();
      return;
    }

    onTypingStart();
    stopTypingSoon();
  };

  const handleSend = (): void => {
    if (disabled || sending) return;
    if (value.trim().length === 0) return;
    if (typingIdleRef.current !== null) {
      window.clearTimeout(typingIdleRef.current);
      typingIdleRef.current = null;
    }
    onTypingStop();
    onSend();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSend();
    }
  };

  const insertEmoji = (emoji: string): void => {
    if (disabled) return;
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? value.length;
    const end = textarea?.selectionEnd ?? value.length;
    const next = `${value.slice(0, start)}${emoji}${value.slice(end)}`.slice(
      0,
      CONNECT_MESSAGE_MAX_LENGTH,
    );
    onChange(next);
    setEmojiOpen(false);

    window.requestAnimationFrame(() => {
      if (!textarea) return;
      const cursor = Math.min(start + emoji.length, next.length);
      textarea.focus();
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  return (
    <div className="shrink-0 border-t border-line bg-elevated p-2 sm:p-2.5">
      <div
        className={[
          "relative flex items-end gap-1.5 rounded-[12px] border bg-field px-2 py-1",
          disabled ? "border-line-subtle opacity-70" : "border-line",
        ].join(" ")}
      >
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center text-ink-muted"
          title="Attachments are not available in this release."
        >
          <PlusIcon size={17} />
        </span>

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={
            disabled ? (disabledReason ?? "This conversation is read-only.") : placeholder
          }
          disabled={disabled}
          aria-label="Message text"
          className="max-h-[132px] min-h-8 min-w-0 flex-1 resize-none bg-transparent py-1.5 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-ink-muted"
        />

        <div className="relative flex shrink-0 items-center gap-1">
          <ConnectUnavailableControl
            label="@"
            reason="Mentions are not part of the approved Connect contract yet."
            className="hidden border-transparent px-1.5 py-1 text-[13px] sm:inline-flex"
          />

          <div className="relative">
            <ConnectIconButton
              label="Insert an emoji"
              aria-expanded={emojiOpen}
              aria-controls={emojiOpen ? emojiPanelId : undefined}
              disabled={disabled}
              onClick={() => setEmojiOpen((previous) => !previous)}
            >
              <span aria-hidden="true" className="text-base">
                ☺
              </span>
            </ConnectIconButton>

            {emojiOpen && (
              <div
                id={emojiPanelId}
                role="group"
                aria-label="Insert an emoji"
                className="absolute bottom-full right-0 z-20 mb-2 grid w-48 grid-cols-4 gap-1 rounded-[10px] border border-line bg-elevated p-2 shadow-[var(--dropdown-shadow)]"
              >
                {REACTION_PALETTE.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`Insert ${emoji}`}
                    onClick={() => insertEmoji(emoji)}
                    className={[
                      "grid size-8 place-items-center rounded-md text-lg hover:bg-hover",
                      CONNECT_FOCUS_RING,
                    ].join(" ")}
                  >
                    <span aria-hidden="true">{emoji}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSend}
            disabled={disabled || sending || value.trim().length === 0}
            aria-label="Send message"
            className={[
              "grid size-8 shrink-0 place-items-center rounded-[10px] bg-brand text-ink-onbrand",
              "hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45",
              CONNECT_FOCUS_RING,
            ].join(" ")}
          >
            {sending ? (
              <span
                aria-hidden="true"
                className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
              />
            ) : (
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3Z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {disabled && (
        <p className="mt-1 px-1 text-[10px] text-ink-muted">{disabledReason ?? "Read-only"}</p>
      )}
    </div>
  );
};
