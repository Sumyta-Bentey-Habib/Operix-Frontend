"use client";

import React, { useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { SearchIcon } from "@/components/icons";
import { connectApi } from "../../api/connect.api";
import type {
  ChatConversation,
  ChatSearchResponse,
  ChatSearchSort,
} from "../../types/connect.types";
import { getConnectErrorMessage } from "../../utils/connect-errors";
import { formatDateTime, localDayEndIso, localDayStartIso } from "../../utils/connect-format";
import {
  CONNECT_FOCUS_RING,
  ConnectButton,
  ConnectSkeleton,
} from "../ConnectPrimitives/ConnectPrimitives";

export interface SearchMessagesDialogProps {
  open: boolean;
  conversations: ChatConversation[];
  initialConversationId: string | null;
  onClose: () => void;
  onOpenConversation: (conversationId: string) => void;
}

const PAGE_SIZE = 20;

const SORT_OPTIONS: Array<{ value: ChatSearchSort; label: string }> = [
  { value: "relevance", label: "Relevance" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

export const SearchMessagesDialog: React.FC<SearchMessagesDialogProps> = (props) => {
  if (!props.open) return null;
  return (
    <SearchMessagesDialogContent
      conversations={props.conversations}
      initialConversationId={props.initialConversationId}
      onClose={props.onClose}
      onOpenConversation={props.onOpenConversation}
    />
  );
};

const SearchMessagesDialogContent: React.FC<Omit<SearchMessagesDialogProps, "open">> = ({
  conversations,
  initialConversationId,
  onClose,
  onOpenConversation,
}) => {
  const [query, setQuery] = useState("");
  const [conversationId, setConversationId] = useState(initialConversationId ?? "");
  const [senderId, setSenderId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState<ChatSearchSort>(initialConversationId ? "newest" : "relevance");
  const [page, setPage] = useState(1);
  const [response, setResponse] = useState<ChatSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === conversationId) ?? null,
    [conversationId, conversations],
  );

  const runSearch = async (targetPage = 1): Promise<void> => {
    if (loading) return;

    if (fromDate && toDate && fromDate > toDate) {
      setError("The start date must not be after the end date.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await connectApi.searchMessages({
        q: query.trim() || undefined,
        conversationId: conversationId || undefined,
        senderId: senderId || undefined,
        from: localDayStartIso(fromDate) ?? undefined,
        to: localDayEndIso(toDate) ?? undefined,
        sort,
        page: targetPage,
        limit: PAGE_SIZE,
      });
      setResponse(result);
      setPage(targetPage);
      setHasSearched(true);
    } catch (requestError) {
      setError(getConnectErrorMessage(requestError, "Search failed."));
    } finally {
      setLoading(false);
    }
  };

  const results = response?.data ?? [];
  const canGoPrevious = page > 1;
  const canGoNext = Boolean(response && page < response.meta.totalPages);

  return (
    <Modal
      open
      onClose={onClose}
      title="Search messages"
      description="Full-text search across conversations you can already read. Excerpts are rendered as plain text."
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void runSearch(1);
        }}
      >
        <label className="relative block">
          <span className="sr-only">Search text</span>
          <SearchIcon
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            autoFocus
            type="search"
            value={query}
            maxLength={200}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search messages…"
            className={[
              "h-10 w-full rounded-[10px] border border-line bg-field ps-9 pe-3 text-sm text-ink",
              "placeholder:text-ink-muted",
              CONNECT_FOCUS_RING,
            ].join(" ")}
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
            Conversation
            <select
              value={conversationId}
              onChange={(event) => {
                setConversationId(event.target.value);
                setSenderId("");
              }}
              className={[
                "h-9 rounded-[8px] border border-line bg-field px-2 text-[12px] font-normal normal-case tracking-normal text-ink",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            >
              <option value="">All conversations</option>
              {conversations.map((conversation) => (
                <option key={conversation.id} value={conversation.id}>
                  {conversation.channel ? `# ${conversation.title}` : conversation.title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
            Sender
            <select
              value={senderId}
              onChange={(event) => setSenderId(event.target.value)}
              disabled={!selectedConversation}
              title={
                selectedConversation
                  ? undefined
                  : "Choose a conversation first to filter by one of its participants."
              }
              className={[
                "h-9 rounded-[8px] border border-line bg-field px-2 text-[12px] font-normal normal-case tracking-normal text-ink disabled:opacity-55",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            >
              <option value="">
                {selectedConversation ? "Any participant" : "Pick a conversation"}
              </option>
              {selectedConversation?.participants.map((participant) => (
                <option key={participant.user.id} value={participant.user.id}>
                  {participant.user.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
            From
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => setFromDate(event.target.value)}
              className={[
                "h-9 rounded-[8px] border border-line bg-field px-2 text-[12px] font-normal text-ink",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            />
          </label>

          <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
            To
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => setToDate(event.target.value)}
              className={[
                "h-9 rounded-[8px] border border-line bg-field px-2 text-[12px] font-normal text-ink",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            />
          </label>

          <label className="col-span-2 flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
            Sort
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as ChatSearchSort)}
              className={[
                "h-9 rounded-[8px] border border-line bg-field px-2 text-[12px] font-normal normal-case tracking-normal text-ink",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[8px] bg-brand-soft px-2.5 py-2 text-xs text-[var(--destructive)]"
          >
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-2">
          <p className="text-[10.5px] text-ink-muted">
            {query.trim()
              ? "Full-text matches, not substring or fuzzy matching."
              : "Filter-only browse of recent messages."}
          </p>
          <ConnectButton type="submit" variant="primary" size="sm" disabled={loading}>
            {loading ? "Searching…" : "Search"}
          </ConnectButton>
        </div>

        <div className="min-h-40 border-t border-line pt-3">
          {loading ? (
            <ConnectSkeleton lines={4} />
          ) : !hasSearched ? (
            <p className="py-6 text-center text-xs text-ink-muted">
              Run a search to see matching messages.
            </p>
          ) : results.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-muted">
              No messages matched this search.
            </p>
          ) : (
            <ul className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pe-1">
              {results.map((result) => (
                <li key={result.messageId}>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenConversation(result.conversation.id);
                      onClose();
                    }}
                    className={[
                      "w-full rounded-[10px] border border-line px-2.5 py-2 text-start hover:bg-hover",
                      CONNECT_FOCUS_RING,
                    ].join(" ")}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[11.5px] font-semibold text-ink">
                        {result.conversation.channel
                          ? `# ${result.conversation.channel.name}`
                          : result.conversation.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-ink-muted">
                        {formatDateTime(result.createdAt)}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] text-ink-muted">
                      {result.author.name}
                    </span>
                    <span className="mt-1 block whitespace-pre-wrap break-words text-[12px] text-ink-secondary">
                      {result.excerpt}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {hasSearched && response && response.meta.total > 0 && (
            <div className="mt-2 flex items-center justify-between text-[10.5px] text-ink-muted">
              <span>
                Page {response.meta.page} of {Math.max(response.meta.totalPages, 1)} ·{" "}
                {response.meta.total} result{response.meta.total === 1 ? "" : "s"}
              </span>
              <span className="flex gap-1">
                <ConnectButton
                  size="sm"
                  variant="secondary"
                  disabled={!canGoPrevious || loading}
                  onClick={() => void runSearch(page - 1)}
                >
                  Previous
                </ConnectButton>
                <ConnectButton
                  size="sm"
                  variant="secondary"
                  disabled={!canGoNext || loading}
                  onClick={() => void runSearch(page + 1)}
                >
                  Next
                </ConnectButton>
              </span>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};
