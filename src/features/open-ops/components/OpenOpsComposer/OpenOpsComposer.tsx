"use client";

import React, { useEffect, useRef } from "react";
import {
  OPEN_OPS_MESSAGE_MAX_LENGTH,
  OPEN_OPS_MESSAGE_MIN_LENGTH,
  OPEN_OPS_STRINGS,
} from "../../constants/open-ops-constants";
import { OPEN_OPS_FOCUS_RING } from "../ConversationSidebar/ConversationRowActions";

export interface OpenOpsComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onRetry: () => void;
  sending: boolean;
  disabled: boolean;
  disabledReason?: string | null;
  error: string | null;
  rateLimitRemaining: number;
}

export const OpenOpsComposer: React.FC<OpenOpsComposerProps> = ({
  value,
  onChange,
  onSend,
  onRetry,
  sending,
  disabled,
  disabledReason,
  error,
  rateLimitRemaining,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const trimmed = value.trim();
  const tooShort = trimmed.length > 0 && trimmed.length < OPEN_OPS_MESSAGE_MIN_LENGTH;
  const tooLong = value.length > OPEN_OPS_MESSAGE_MAX_LENGTH;
  const throttled = rateLimitRemaining > 0;
  const canSend =
    !disabled &&
    !sending &&
    !throttled &&
    trimmed.length >= OPEN_OPS_MESSAGE_MIN_LENGTH &&
    trimmed.length <= OPEN_OPS_MESSAGE_MAX_LENGTH;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }, [value]);

  const submit = (): void => {
    if (!canSend) return;
    onSend();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="shrink-0 border-t border-line bg-elevated px-3 pb-3 pt-2 sm:px-4">
      {error && (
        <div
          role="alert"
          className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[rgba(239,68,68,0.35)] bg-brand-soft px-2.5 py-2"
        >
          <div className="min-w-0">
            <p className="break-words text-[12px] leading-relaxed text-ink">{error}</p>
            <p className="mt-0.5 text-[11px] text-ink-secondary">
              Your draft is still here so you can retry.
            </p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            disabled={sending || throttled}
            className={[
              "shrink-0 rounded-[8px] border border-[rgba(239,68,68,0.4)] bg-elevated px-2.5 py-1 text-[11.5px] font-semibold text-brand",
              "hover:bg-hover disabled:cursor-not-allowed disabled:opacity-55",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            {OPEN_OPS_STRINGS.retrySend}
          </button>
        </div>
      )}

      {throttled && (
        <p role="status" className="mb-2 px-1 text-[11px] font-medium text-ink-secondary">
          You can try again in {rateLimitRemaining}s.
        </p>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className={[
          "rounded-[14px] border bg-field px-3 pb-2 pt-2 transition-colors",
          "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand",
          disabled || sending
            ? "border-line-subtle opacity-85"
            : "border-line focus-within:border-line-strong",
        ].join(" ")}
      >
        <label htmlFor="open-ops-composer" className="sr-only">
          {OPEN_OPS_STRINGS.composerLabel}
        </label>
        <textarea
          ref={textareaRef}
          id="open-ops-composer"
          name="content"
          rows={1}
          value={value}
          disabled={disabled || sending}
          onChange={(event) => onChange(event.target.value.slice(0, OPEN_OPS_MESSAGE_MAX_LENGTH))}
          onKeyDown={handleKeyDown}
          placeholder={
            disabled
              ? (disabledReason ?? OPEN_OPS_STRINGS.composerPlaceholder)
              : sending
                ? OPEN_OPS_STRINGS.pendingAssistant
                : OPEN_OPS_STRINGS.composerPlaceholder
          }
          className="max-h-[160px] min-h-[42px] w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-ink-muted disabled:cursor-not-allowed"
        />

        <div className="mt-1 flex flex-wrap items-center justify-end gap-x-3 gap-y-1.5">
          <div className="flex shrink-0 items-center gap-2">
            <span
              aria-live="polite"
              className={[
                "text-[10.5px] tabular-nums",
                tooLong
                  ? "font-semibold text-critical"
                  : tooShort
                    ? "text-caution"
                    : "text-ink-muted",
              ].join(" ")}
            >
              {tooShort
                ? "At least 3 characters"
                : `${value.length}/${OPEN_OPS_MESSAGE_MAX_LENGTH}`}
            </span>
            <button
              type="submit"
              disabled={!canSend}
              aria-label={OPEN_OPS_STRINGS.send}
              title={OPEN_OPS_STRINGS.send}
              className={[
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-brand px-3",
                "text-[12px] font-semibold text-ink-inverse hover:bg-brand-hover",
                "disabled:cursor-not-allowed disabled:opacity-45",
                OPEN_OPS_FOCUS_RING,
              ].join(" ")}
            >
              {sending ? (
                <span
                  aria-hidden="true"
                  className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none"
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
              <span className="hidden sm:inline">
                {sending ? OPEN_OPS_STRINGS.sending : "Send"}
              </span>
            </button>
          </div>
        </div>
      </form>

      {disabled && disabledReason && (
        <p className="mt-1.5 px-1 text-[11px] text-ink-muted">{disabledReason}</p>
      )}
    </div>
  );
};
