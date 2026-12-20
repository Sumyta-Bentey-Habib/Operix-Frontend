"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { LockIcon } from "@/components/icons";
import { connectApi } from "../../api/connect.api";
import type { ChatChannelDetail, ChatRecipient } from "../../types/connect.types";
import { getConnectErrorMessage } from "../../utils/connect-errors";
import { getChannelRoleLabel, getVisibilityLabel } from "../../utils/connect-format";
import {
  CONNECT_FOCUS_RING,
  ConnectAvatar,
  ConnectBadge,
  ConnectButton,
} from "../ConnectPrimitives/ConnectPrimitives";

export interface ChannelManagementDialogProps {
  open: boolean;
  detail: ChatChannelDetail | null;
  viewerId: string;
  onClose: () => void;
  onUpdated: (detail: ChatChannelDetail) => void;
  onLeft: (conversationId: string) => void;
}

type BusyAction = "save" | "invite" | "leave" | null;

export const ChannelManagementDialog: React.FC<ChannelManagementDialogProps> = (props) => {
  if (!props.open) return null;

  if (!props.detail) {
    return (
      <Modal open onClose={props.onClose} title="Channel management">
        <p className="text-sm text-ink-muted">Channel details are not available.</p>
      </Modal>
    );
  }

  return (
    <ChannelManagementContent
      key={props.detail.id}
      detail={props.detail}
      viewerId={props.viewerId}
      onClose={props.onClose}
      onUpdated={props.onUpdated}
      onLeft={props.onLeft}
    />
  );
};

type ChannelManagementContentProps = Omit<ChannelManagementDialogProps, "open" | "detail"> & {
  detail: ChatChannelDetail;
};

const ChannelManagementContent: React.FC<ChannelManagementContentProps> = ({
  detail,
  viewerId,
  onClose,
  onUpdated,
  onLeft,
}) => {
  const [name, setName] = useState(detail.name);
  const [description, setDescription] = useState(detail.description ?? "");
  const [inviteQuery, setInviteQuery] = useState("");
  const [candidates, setCandidates] = useState<ChatRecipient[]>([]);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [busy, setBusy] = useState<BusyAction>(null);
  const [pendingParticipantId, setPendingParticipantId] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (busy !== null) return undefined;

    const controller = new AbortController();
    const request = window.setTimeout(
      () => {
        setCandidateLoading(true);
        connectApi
          .listRecipients(
            { search: inviteQuery.trim() || undefined, limit: 15 },
            { signal: controller.signal },
          )
          .then((response) => setCandidates(response.data))
          .catch(() => setCandidates([]))
          .finally(() => {
            if (!controller.signal.aborted) setCandidateLoading(false);
          });
      },
      inviteQuery ? 250 : 0,
    );

    return () => {
      window.clearTimeout(request);
      controller.abort();
    };
  }, [busy, inviteQuery]);

  const participantIds = useMemo(
    () => new Set(detail.participants.map((participant) => participant.user.id)),
    [detail],
  );

  const isOwner = detail.owner.id === viewerId;
  const isAdmin = isOwner || detail.viewerRole === "ADMIN";
  const inviteCandidates = candidates.filter(
    (candidate) => !participantIds.has(candidate.id) && candidate.id !== viewerId,
  );

  const run = async (action: BusyAction, task: () => Promise<void>): Promise<void> => {
    if (busy) return;
    setBusy(action);
    setError(null);
    try {
      await task();
    } catch (requestError) {
      setError(getConnectErrorMessage(requestError, "The channel could not be updated."));
    } finally {
      setBusy(null);
    }
  };

  const handleSave = (): Promise<void> =>
    run("save", async () => {
      const updated = await connectApi.updateChannel(detail.id, {
        name: name.trim(),
        description: description.trim(),
      });
      onUpdated(updated);
    });

  const handleInvite = (userId: string): Promise<void> =>
    run("invite", async () => {
      const updated = await connectApi.addChannelParticipant(detail.id, userId);
      onUpdated(updated);
      setInviteQuery("");
      setCandidates([]);
    });

  const handleRemove = (userId: string): Promise<void> =>
    run("invite", async () => {
      const updated = await connectApi.removeChannelParticipant(detail.id, userId);
      onUpdated(updated);
    });

  const handleTransfer = (userId: string): Promise<void> =>
    run("invite", async () => {
      const updated = await connectApi.transferChannelOwnership(detail.id, userId);
      onUpdated(updated);
      setPendingParticipantId(null);
    });

  const handleLeave = (): Promise<void> =>
    run("leave", async () => {
      await connectApi.leaveChannel(detail.id);
      onLeft(detail.id);
      onClose();
    });

  return (
    <Modal
      open
      onClose={onClose}
      title={`Manage #${detail.name}`}
      description={`${getVisibilityLabel(detail.visibility)}${
        detail.team ? ` · ${detail.team.name}` : ""
      } · owned by ${detail.owner.name}`}
    >
      <div className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto pe-1">
        {error && (
          <p
            role="alert"
            className="rounded-[8px] bg-brand-soft px-2.5 py-2 text-xs text-[var(--destructive)]"
          >
            {error}
          </p>
        )}

        {!isAdmin && (
          <p className="rounded-[8px] border border-line px-2.5 py-2 text-[11px] text-ink-muted">
            You are a channel member. Only a channel admin or the owner can edit details or manage
            members.
          </p>
        )}

        {isAdmin && (
          <section className="flex flex-col gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Channel details
            </h3>
            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              Name
              <input
                value={name}
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                className={[
                  "h-9 rounded-[8px] border border-line bg-field px-2.5 text-[13px] font-normal normal-case tracking-normal text-ink",
                  CONNECT_FOCUS_RING,
                ].join(" ")}
              />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
              Description
              <textarea
                value={description}
                maxLength={500}
                rows={2}
                onChange={(event) => setDescription(event.target.value)}
                className={[
                  "resize-none rounded-[8px] border border-line bg-field px-2.5 py-1.5 text-[13px] font-normal normal-case tracking-normal text-ink",
                  CONNECT_FOCUS_RING,
                ].join(" ")}
              />
            </label>
            <div className="flex justify-end">
              <ConnectButton
                size="sm"
                variant="primary"
                disabled={busy !== null || name.trim().length === 0}
                onClick={() => void handleSave()}
              >
                {busy === "save" ? "Saving…" : "Save changes"}
              </ConnectButton>
            </div>
            <p className="text-[10px] text-ink-muted">
              Visibility and Team scope cannot be changed in V1.
            </p>
          </section>
        )}

        <section className="flex flex-col gap-2 border-t border-line pt-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            Members
          </h3>
          <ul className="flex flex-col gap-1">
            {detail.participants.map((participant) => {
              const isParticipantOwner = participant.user.id === detail.owner.id;
              const isSelf = participant.user.id === viewerId;
              return (
                <li
                  key={participant.user.id}
                  className="flex items-center gap-2 rounded-[8px] border border-line-subtle px-2 py-1.5"
                >
                  <ConnectAvatar name={participant.user.name} size="sm" decorative />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[12px] font-medium text-ink">
                        {participant.user.name}
                      </span>
                      {isSelf && <span className="text-[10px] text-ink-muted">(you)</span>}
                      {isParticipantOwner && (
                        <ConnectBadge tone="brand" className="gap-1">
                          <LockIcon size={9} /> Owner
                        </ConnectBadge>
                      )}
                    </span>
                    <span className="block text-[10px] text-ink-muted">
                      {getChannelRoleLabel(participant.role)}
                    </span>
                  </span>

                  {isAdmin && !isSelf && !isParticipantOwner && (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void handleRemove(participant.user.id)}
                      className={[
                        "rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[var(--destructive)] hover:bg-brand-soft disabled:opacity-55",
                        CONNECT_FOCUS_RING,
                      ].join(" ")}
                    >
                      Remove
                    </button>
                  )}

                  {isOwner &&
                    !isSelf &&
                    (pendingParticipantId === participant.user.id ? (
                      <span className="flex items-center gap-1">
                        <span className="text-[10px] text-ink-muted">Make owner?</span>
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => void handleTransfer(participant.user.id)}
                          className={[
                            "rounded-md bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-ink-onbrand disabled:opacity-55",
                            CONNECT_FOCUS_RING,
                          ].join(" ")}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingParticipantId(null)}
                          className="rounded-md px-1 py-0.5 text-[10px] text-ink-muted hover:text-ink"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => setPendingParticipantId(participant.user.id)}
                        className={[
                          "rounded-md px-1.5 py-0.5 text-[10px] font-medium text-ink-muted hover:bg-hover hover:text-ink disabled:opacity-55",
                          CONNECT_FOCUS_RING,
                        ].join(" ")}
                      >
                        Transfer owner
                      </button>
                    ))}
                </li>
              );
            })}
          </ul>
          <p className="text-[10px] text-ink-muted">
            The owner cannot be removed or leave until ownership is transferred.
          </p>
        </section>

        {isAdmin && (
          <section className="flex flex-col gap-2 border-t border-line pt-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Invite a person
            </h3>
            <input
              type="search"
              value={inviteQuery}
              onChange={(event) => setInviteQuery(event.target.value)}
              placeholder="Search people…"
              className={[
                "h-9 rounded-[8px] border border-line bg-field px-2.5 text-[13px] text-ink placeholder:text-ink-muted",
                CONNECT_FOCUS_RING,
              ].join(" ")}
            />
            <p className="text-[10px] text-ink-muted">
              The list is the Connect recipient directory. The server still authorizes every
              invitation, including Team membership for a Team channel.
            </p>
            {candidateLoading ? (
              <p className="text-[11px] text-ink-muted">Loading people…</p>
            ) : inviteCandidates.length === 0 ? (
              <p className="text-[11px] text-ink-muted">No additional people found.</p>
            ) : (
              <ul className="flex max-h-40 flex-col gap-1 overflow-y-auto">
                {inviteCandidates.map((candidate) => (
                  <li key={candidate.id} className="flex items-center gap-2">
                    <ConnectAvatar name={candidate.name} size="sm" decorative />
                    <span className="min-w-0 flex-1 truncate text-[12px] text-ink">
                      {candidate.name}
                    </span>
                    <ConnectButton
                      size="sm"
                      variant="secondary"
                      disabled={busy !== null}
                      onClick={() => void handleInvite(candidate.id)}
                    >
                      Invite
                    </ConnectButton>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="text-[10px] text-ink-muted">
            {isOwner ? "You own this channel." : "Leaving removes your membership and live access."}
          </span>
          {isOwner ? (
            <ConnectBadge tone="neutral">Owner</ConnectBadge>
          ) : confirmLeave ? (
            <span className="flex items-center gap-1.5">
              <ConnectButton size="sm" variant="secondary" onClick={() => setConfirmLeave(false)}>
                Cancel
              </ConnectButton>
              <ConnectButton
                size="sm"
                variant="danger"
                disabled={busy !== null}
                onClick={() => void handleLeave()}
              >
                {busy === "leave" ? "Leaving…" : "Confirm leave"}
              </ConnectButton>
            </span>
          ) : (
            <ConnectButton size="sm" variant="danger" onClick={() => setConfirmLeave(true)}>
              Leave channel
            </ConnectButton>
          )}
        </section>
      </div>
    </Modal>
  );
};
