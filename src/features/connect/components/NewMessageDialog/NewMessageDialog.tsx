"use client";

import React, { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { SearchIcon } from "@/components/icons";
import { connectApi } from "../../api/connect.api";
import type { ChatRecipient } from "../../types/connect.types";
import { getConnectErrorMessage } from "../../utils/connect-errors";
import { getRoleLabel } from "../../utils/connect-format";
import {
  CONNECT_FOCUS_RING,
  ConnectAvatar,
  ConnectBadge,
  ConnectButton,
  ConnectSkeleton,
} from "../ConnectPrimitives/ConnectPrimitives";

export interface NewMessageDialogProps {
  open: boolean;
  onClose: () => void;
  onStarted: (conversationId: string) => void;
}

const RECIPIENT_LIMIT = 20;

export const NewMessageDialog: React.FC<NewMessageDialogProps> = (props) => {
  if (!props.open) return null;
  return <NewMessageDialogContent onClose={props.onClose} onStarted={props.onStarted} />;
};

const NewMessageDialogContent: React.FC<Omit<NewMessageDialogProps, "open">> = ({
  onClose,
  onStarted,
}) => {
  const [query, setQuery] = useState("");
  const [recipients, setRecipients] = useState<ChatRecipient[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    const timer = window.setTimeout(
      () => {
        setLoading(true);
        setError(null);

        connectApi
          .listRecipients(
            { search: query.trim() || undefined, limit: RECIPIENT_LIMIT },
            { signal: controller.signal },
          )
          .then((response) => {
            if (requestRef.current !== requestId) return;
            setRecipients(response.data);
            setHasMore(response.meta.hasMore);
          })
          .catch((requestError: unknown) => {
            if (controller.signal.aborted || requestRef.current !== requestId) return;
            setError(getConnectErrorMessage(requestError, "People could not be loaded."));
          })
          .finally(() => {
            if (requestRef.current === requestId) setLoading(false);
          });
      },
      query ? 250 : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const startConversation = async (recipient: ChatRecipient): Promise<void> => {
    if (!recipient.dmEligible || startingId) return;
    setStartingId(recipient.id);
    setError(null);

    try {
      const response = await connectApi.createDirectConversation(recipient.id);
      onStarted(response.conversation.id);
      onClose();
    } catch (requestError) {
      setError(getConnectErrorMessage(requestError, "The conversation could not be started."));
    } finally {
      setStartingId(null);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="New direct message"
      description="Only people the backend confirms you may message are listed."
    >
      <div className="flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">Search people</span>
          <SearchIcon
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people…"
            className={[
              "h-10 w-full rounded-[10px] border border-line bg-field ps-9 pe-3 text-sm text-ink",
              "placeholder:text-ink-muted",
              CONNECT_FOCUS_RING,
            ].join(" ")}
          />
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-[8px] bg-brand-soft px-2.5 py-2 text-xs text-[var(--destructive)]"
          >
            {error}
          </p>
        )}

        <div className="min-h-48">
          {loading ? (
            <ConnectSkeleton lines={4} />
          ) : recipients.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-muted">
              {query
                ? "No eligible people match this search."
                : "No eligible people are available to message right now."}
            </p>
          ) : (
            <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto pe-1">
              {recipients.map((recipient) => (
                <li key={recipient.id}>
                  <button
                    type="button"
                    disabled={!recipient.dmEligible || startingId !== null}
                    onClick={() => void startConversation(recipient)}
                    className={[
                      "flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-start",
                      "hover:bg-hover disabled:cursor-not-allowed disabled:opacity-55",
                      CONNECT_FOCUS_RING,
                    ].join(" ")}
                  >
                    <ConnectAvatar name={recipient.name} size="sm" decorative />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-ink">
                          {recipient.name}
                        </span>
                        <ConnectBadge tone={recipient.role === "SUPER_ADMIN" ? "brand" : "neutral"}>
                          {getRoleLabel(recipient.role)}
                        </ConnectBadge>
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-ink-muted">
                        {recipient.team?.name ?? "No Team"}
                      </span>
                    </span>
                    {startingId === recipient.id && (
                      <span className="text-[11px] text-ink-muted">Opening…</span>
                    )}
                    {!recipient.dmEligible && (
                      <span className="text-[10px] text-ink-muted">Not eligible</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {hasMore && !loading && (
            <p className="pt-2 text-[10.5px] text-ink-muted">
              Showing the first {RECIPIENT_LIMIT} matches. Refine the search to narrow the list.
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <ConnectButton variant="secondary" onClick={onClose}>
            Close
          </ConnectButton>
        </div>
      </div>
    </Modal>
  );
};
