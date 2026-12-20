"use client";

import React from "react";
import { LockIcon } from "@/components/icons";
import { Modal } from "@/components/ui/Modal";
import type { ChatChannelListItem } from "../../types/connect.types";
import { getVisibilityLabel } from "../../utils/connect-format";
import {
  CONNECT_FOCUS_RING,
  ConnectButton,
  ConnectSkeleton,
} from "../ConnectPrimitives/ConnectPrimitives";

export interface BrowseChannelsDialogProps {
  open: boolean;
  channels: ChatChannelListItem[];
  loading: boolean;
  joiningId: string | null;
  error: string | null;
  onClose: () => void;
  onJoin: (channel: ChatChannelListItem) => void;
  onOpen: (channel: ChatChannelListItem) => void;
}

/**
 * Discovery is not read access: the backend list already tells us whether each
 * channel is joined and whether the viewer may join it. Private channels never
 * appear here because they are invitation-only.
 */
export const BrowseChannelsDialog: React.FC<BrowseChannelsDialogProps> = ({
  open,
  channels,
  loading,
  joiningId,
  error,
  onClose,
  onJoin,
  onOpen,
}) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Browse channels"
    description="Channels you can already read open directly. Others can be joined when the backend permits it."
  >
    <div className="flex min-h-48 flex-col gap-2">
      {error && (
        <p
          role="alert"
          className="rounded-[8px] bg-brand-soft px-2.5 py-2 text-xs text-[var(--destructive)]"
        >
          {error}
        </p>
      )}

      {loading ? (
        <ConnectSkeleton lines={5} />
      ) : channels.length === 0 ? (
        <p className="py-6 text-center text-xs text-ink-muted">
          No channels are discoverable for your account yet.
        </p>
      ) : (
        <ul className="flex max-h-[26rem] flex-col gap-1 overflow-y-auto pe-1">
          {channels.map((channel) => (
            <li
              key={channel.id}
              className="flex items-center gap-3 rounded-[10px] border border-line px-2.5 py-2"
            >
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-subtle text-sm font-semibold text-ink-muted"
              >
                {channel.visibility === "PRIVATE" ? <LockIcon size={14} /> : "#"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-ink">
                  {channel.name}
                </span>
                <span className="mt-0.5 block truncate text-[10.5px] text-ink-muted">
                  {getVisibilityLabel(channel.visibility)}
                  {channel.team ? ` · ${channel.team.name}` : ""} · {channel.participantCount}{" "}
                  member
                  {channel.participantCount === 1 ? "" : "s"}
                </span>
              </span>

              {channel.joined ? (
                <ConnectButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    onOpen(channel);
                    onClose();
                  }}
                >
                  Open
                </ConnectButton>
              ) : channel.canJoin ? (
                <ConnectButton
                  size="sm"
                  variant="primary"
                  onClick={() => onJoin(channel)}
                  disabled={joiningId !== null}
                >
                  {joiningId === channel.id ? "Joining…" : "Join"}
                </ConnectButton>
              ) : (
                <span className="px-1 text-[10px] text-ink-muted">Not joinable</span>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="text-[10px] leading-relaxed text-ink-muted">
        Private channels are invitation-only and are never listed. Ask a channel admin to invite
        you.{" "}
        <button
          type="button"
          onClick={onClose}
          className={["font-semibold text-brand hover:underline", CONNECT_FOCUS_RING].join(" ")}
        >
          Close
        </button>
      </p>
    </div>
  </Modal>
);
