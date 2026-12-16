"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { teamApi } from "@/features/teams/api/team.api";
import type { Team } from "@/features/teams/types/team.types";
import { connectApi } from "../../api/connect.api";
import type { ChatChannelDetail, ChatChannelVisibility } from "../../types/connect.types";
import { getConnectErrorMessage } from "../../utils/connect-errors";
import { getVisibilityDescription } from "../../utils/connect-format";
import { CONNECT_FOCUS_RING, ConnectButton } from "../ConnectPrimitives/ConnectPrimitives";

export interface CreateChannelDialogProps {
  open: boolean;
  role: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
  onClose: () => void;
  onCreated: (channel: ChatChannelDetail) => void;
}

const NAME_MAX = 80;
const DESCRIPTION_MAX = 500;

export const CreateChannelDialog: React.FC<CreateChannelDialogProps> = (props) => {
  if (!props.open) return null;
  return (
    <CreateChannelDialogContent
      role={props.role}
      onClose={props.onClose}
      onCreated={props.onCreated}
    />
  );
};

const CreateChannelDialogContent: React.FC<Omit<CreateChannelDialogProps, "open">> = ({
  role,
  onClose,
  onCreated,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<ChatChannelVisibility>(
    role === "MEMBER" ? "PRIVATE" : "ORGANIZATION",
  );
  const [teamId, setTeamId] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const canUseTeam = role === "SUPER_ADMIN" || role === "ADMIN";
  const [teamsLoading, setTeamsLoading] = useState(canUseTeam);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canUseOrganization = role === "SUPER_ADMIN" || role === "ADMIN";

  useEffect(() => {
    if (!canUseTeam) return undefined;

    const controller = new AbortController();

    teamApi
      .list({ page: 1, limit: 100 }, { signal: controller.signal })
      .then((response) => setTeams(response.data))
      .catch(() => setTeams([]))
      .finally(() => {
        if (!controller.signal.aborted) setTeamsLoading(false);
      });

    return () => controller.abort();
  }, [canUseTeam]);

  const submit = async (): Promise<void> => {
    if (submitting) return;
    const trimmedName = name.trim();

    if (trimmedName.length === 0) {
      setError("A channel name is required.");
      return;
    }
    if (visibility === "TEAM" && !teamId) {
      setError("Choose the Team that owns this channel.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const created = await connectApi.createChannel({
        name: trimmedName,
        ...(description.trim() ? { description: description.trim() } : {}),
        visibility,
        ...(visibility === "TEAM" ? { teamId } : {}),
      });
      onCreated(created);
      onClose();
    } catch (requestError) {
      setError(getConnectErrorMessage(requestError, "The channel could not be created."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Create a channel"
      description="Visibility decides who can discover the channel. Membership is still required to read it."
    >
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          Name
          <input
            value={name}
            maxLength={NAME_MAX}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. operations"
            className={[
              "h-10 rounded-[10px] border border-line bg-field px-3 text-sm font-normal normal-case tracking-normal text-ink",
              "placeholder:text-ink-muted",
              CONNECT_FOCUS_RING,
            ].join(" ")}
          />
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          Description (optional)
          <textarea
            value={description}
            maxLength={DESCRIPTION_MAX}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            placeholder="What is this channel for?"
            className={[
              "resize-none rounded-[10px] border border-line bg-field px-3 py-2 text-sm font-normal normal-case tracking-normal text-ink",
              "placeholder:text-ink-muted",
              CONNECT_FOCUS_RING,
            ].join(" ")}
          />
        </label>

        <div className="flex min-w-0 flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
          <span>Visibility</span>
          <GlideSelect
            options={[
              { value: "PRIVATE", label: "Private" },
              ...(canUseOrganization ? [{ value: "ORGANIZATION", label: "Organization" }] : []),
              ...(canUseTeam
                ? [
                    {
                      value: "TEAM",
                      label: "Team",
                      disabled: teams.length === 0 && !teamsLoading,
                    },
                  ]
                : []),
            ]}
            value={visibility}
            onChange={(next) => {
              const nextVisibility = next as ChatChannelVisibility;
              setVisibility(nextVisibility);
              if (nextVisibility !== "TEAM") setTeamId("");
            }}
            ariaLabel="Visibility"
            variant="field"
            size="auto"
            className="w-full"
            triggerClassName="h-10 w-full rounded-[10px] px-3 text-sm font-normal text-ink"
          />
        </div>

        <p className="text-[11px] leading-relaxed text-ink-muted">
          {getVisibilityDescription(visibility)}
        </p>

        {visibility === "TEAM" && (
          <div className="flex min-w-0 flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            <span>Team</span>
            <GlideSelect
              options={[
                {
                  value: "",
                  label: teamsLoading
                    ? "Loading Teams…"
                    : teams.length === 0
                      ? "No Team available"
                      : "Choose a Team",
                },
                ...teams.map((team) => ({ value: team.id, label: team.name })),
              ]}
              value={teamId}
              onChange={(next) => setTeamId(next)}
              disabled={teamsLoading}
              ariaLabel="Team"
              variant="field"
              size="auto"
              className="w-full"
              triggerClassName="h-10 w-full rounded-[10px] px-3 text-sm font-normal text-ink"
            />
            <span className="text-[10px] font-normal normal-case tracking-normal text-ink-muted">
              A Team channel is owned by the Team&apos;s current administrator. If you are a Super
              Admin creating it for a Team you do not administer, you will not become a participant
              and will not receive message access.
            </span>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-[8px] bg-brand-soft px-2.5 py-2 text-xs text-[var(--destructive)]"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <ConnectButton variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </ConnectButton>
          <ConnectButton variant="primary" onClick={() => void submit()} disabled={submitting}>
            {submitting ? "Creating…" : "Create channel"}
          </ConnectButton>
        </div>
      </div>
    </Modal>
  );
};
