import React, { useEffect, useRef } from "react";
import { ConnectButton, ConnectSkeleton } from "../ConnectPrimitives/ConnectPrimitives";
import { MessageItem, PendingMessageItem, type PendingMessage } from "../MessageItem/MessageItem";
import type { ChatMessage } from "../../types/connect.types";
import {
  formatDaySeparator,
  isSameMessageDay,
  shouldGroupWithPrevious,
} from "../../utils/connect-format";

export interface MessageListProps {
  messages: ChatMessage[];
  pending: PendingMessage[];
  viewerId: string;
  loading: boolean;
  loadingOlder: boolean;
  hasMore: boolean;
  error: string | null;
  typingNames: string[];
  emptyTitle: string;
  emptyMessage: string;
  online: boolean;
  onLoadOlder: () => void;
  onRetryLoad: () => void;
  onToggleReaction: (message: ChatMessage, emoji: string, reactedByViewer: boolean) => void;
  onRetryPending: (clientMessageId: string) => void;
  reactionsDisabled: boolean;
}

/**
 * Conversation transcript.
 *
 * The list scrolls internally. It opens at the newest message, keeps the page
 * anchored while older history is prepended, and only auto-follows new messages
 * when the reader is already at the bottom. No message is marked read here; the
 * workspace owns that deliberate visibility policy.
 */
export const MessageList: React.FC<MessageListProps> = ({
  messages,
  pending,
  viewerId,
  loading,
  loadingOlder,
  hasMore,
  error,
  typingNames,
  emptyTitle,
  emptyMessage,
  online,
  onLoadOlder,
  onRetryLoad,
  onToggleReaction,
  onRetryPending,
  reactionsDisabled,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const previousFirstRef = useRef<{ id: string; sequence: string } | null>(null);
  const shouldStickToBottomRef = useRef(true);

  const first = messages[0] ?? null;
  const lastSequence = messages[messages.length - 1]?.sequence ?? null;

  useEffect(() => {
    const container = scrollRef.current;
    if (!container || !first) return;

    // Older history was prepended: keep the previously visible message where it
    // was instead of jumping to the oldest item of the new page.
    const previousFirst = previousFirstRef.current;
    if (previousFirst && first.sequence !== previousFirst.sequence) {
      const anchor = container.querySelector<HTMLElement>(
        `[data-message-id="${previousFirst.id}"]`,
      );
      anchor?.scrollIntoView?.({ block: "start" });
    }

    previousFirstRef.current = { id: first.id, sequence: first.sequence };
  }, [first]);

  useEffect(() => {
    if (!shouldStickToBottomRef.current) return;
    bottomRef.current?.scrollIntoView?.({ block: "end" });
  }, [lastSequence, typingNames.length, pending.length]);

  const handleScroll = (): void => {
    const container = scrollRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldStickToBottomRef.current = distanceFromBottom < 80;
  };

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]"
      aria-label="Messages"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
    >
      <div className="flex flex-col pb-2">
        {hasMore && (
          <div className="flex justify-center py-2">
            <ConnectButton
              size="sm"
              variant="secondary"
              onClick={onLoadOlder}
              disabled={loadingOlder}
            >
              {loadingOlder ? "Loading earlier messages…" : "Load earlier messages"}
            </ConnectButton>
          </div>
        )}

        {error && (
          <div className="mx-4 mb-2 rounded-[10px] border border-[rgba(239,68,68,0.3)] bg-brand-soft px-3 py-2 text-xs text-[var(--destructive)]">
            <p>{error}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="mt-1 font-semibold underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}

        {loading && messages.length === 0 ? (
          <div className="px-4 py-6">
            <ConnectSkeleton lines={6} />
          </div>
        ) : messages.length === 0 && pending.length === 0 && !error ? (
          <div className="mx-auto max-w-sm px-4 py-10 text-center">
            <p className="text-sm font-semibold text-ink">{emptyTitle}</p>
            <p className="mt-1 text-xs text-ink-muted">{emptyMessage}</p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => {
              const previous = index > 0 ? messages[index - 1] : null;
              const dayBreak =
                previous === null || !isSameMessageDay(previous.createdAt, message.createdAt);
              const grouped =
                !dayBreak &&
                shouldGroupWithPrevious(
                  { authorId: message.author.id, createdAt: message.createdAt },
                  previous ? { authorId: previous.author.id, createdAt: previous.createdAt } : null,
                );

              return (
                <React.Fragment key={message.id}>
                  {dayBreak && (
                    <div className="my-1 flex items-center justify-center">
                      <span className="rounded-full border border-line bg-subtle px-3 py-1 text-[10px] font-medium text-ink-secondary">
                        {formatDaySeparator(message.createdAt)}
                      </span>
                    </div>
                  )}
                  <MessageItem
                    message={message}
                    viewerId={viewerId}
                    grouped={grouped}
                    onToggleReaction={onToggleReaction}
                    reactionsDisabled={reactionsDisabled}
                  />
                </React.Fragment>
              );
            })}

            {pending.map((message) => (
              <PendingMessageItem
                key={message.clientMessageId}
                pending={message}
                onRetry={onRetryPending}
              />
            ))}
          </>
        )}

        {typingNames.length > 0 && (
          <p className="px-4 pt-2 text-[11px] italic text-ink-muted" aria-live="polite">
            {typingNames.join(", ")} {typingNames.length === 1 ? "is" : "are"} typing…
          </p>
        )}

        {!online && (
          <p className="px-4 pt-2 text-[10px] text-ink-muted">
            Live updates are reconnecting. Messages you send are saved through the API.
          </p>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
};
