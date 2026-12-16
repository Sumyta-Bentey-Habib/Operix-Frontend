"use client";

import { useState } from "react";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";
import { useKpiWorkspace } from "@/features/performance/hooks/use-kpi-workspace";
import { useTeamMemberPerformance } from "@/features/performance/hooks/use-team-member-performance";
import { useTeamPerformance } from "@/features/performance/hooks/use-team-performance";
import { canAssignMemberToTeam, canEditTeam, canReassignTeamAdmin } from "@/lib/auth/permissions";
import { isOperixApiError } from "@/lib/api";
import { teamApi } from "../../api/team.api";
import { useTeam } from "../../hooks/use-team";
import type { CreateTeamInput, UpdateTeamInput } from "../../types/team.types";
import { AssignMemberDialog } from "../AssignMemberDialog";
import { getTeamErrorView } from "../team-errors";
import { ReassignAdminDialog } from "../ReassignAdminDialog";
import { TeamForm } from "../TeamForm";
import { TeamAdminPanel } from "./TeamAdminPanel";
import { TeamDetailHeader } from "./TeamDetailHeader";
import { TeamDetailNav } from "./TeamDetailNav";
import { TeamInformationPanel } from "./TeamInformationPanel";
import { TeamMembersPanel } from "./TeamMembersPanel";
import { TeamObjectivesPanel } from "./TeamObjectivesPanel";
import { TeamOverviewBand } from "./TeamOverviewBand";
import { TeamPerformancePanel } from "./TeamPerformancePanel";

export interface TeamDetailsProps {
  teamId: string;
}

export const TeamDetails = ({ teamId }: TeamDetailsProps) => {
  const { viewer } = useAuth();
  const { team, loading, error, setTeam, refresh } = useTeam(teamId);
  const performance = useTeamPerformance(teamId);
  const members = useTeamMemberPerformance(teamId);
  const workspace = useKpiWorkspace(teamId);

  const [editing, setEditing] = useState(false);
  const [updatePending, setUpdatePending] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [reassignPending, setReassignPending] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignPending, setAssignPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reassignError, setReassignError] = useState<string | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);

  if (!viewer) return null;

  const handleUpdate = async (input: CreateTeamInput | UpdateTeamInput) => {
    if (!team || updatePending || Object.keys(input).length === 0 || !canEditTeam(viewer)) return;
    setUpdatePending(true);
    setFormError(null);

    try {
      const updated = await teamApi.update(team.id, input as UpdateTeamInput);
      setTeam(updated);
      setEditing(false);
    } catch (updateError) {
      setFormError(getTeamErrorView(updateError).message);
    } finally {
      setUpdatePending(false);
    }
  };

  const handleReassign = async (adminId: string) => {
    if (!team || reassignPending || team.adminId === adminId || !canReassignTeamAdmin(viewer)) {
      return;
    }
    setReassignPending(true);
    setReassignError(null);

    try {
      const updated = await teamApi.reassignAdmin(team.id, { adminId });
      setTeam(updated);
      setReassignOpen(false);
      void performance.refresh();
    } catch (reassignUpdateError) {
      setReassignError(getTeamErrorView(reassignUpdateError).message);
    } finally {
      setReassignPending(false);
    }
  };

  const handleAssign = async (memberId: string) => {
    if (!team || assignPending || !canAssignMemberToTeam(viewer)) return;
    setAssignPending(true);
    setAssignError(null);

    try {
      const updated = await teamApi.assignMember(team.id, { memberId });
      setTeam(updated);
      setAssignOpen(false);
      void performance.refresh();
      void members.refresh();
    } catch (assignUpdateError) {
      setAssignError(getTeamErrorView(assignUpdateError).message);
    } finally {
      setAssignPending(false);
    }
  };

  if (loading) return <LoadingState message="Loading Team details..." />;

  if (error || !team) {
    const view = getTeamErrorView(error);
    return (
      <ErrorState
        title={isOperixApiError(error) && error.code === "TEAM_NOT_FOUND" ? view.title : undefined}
        message={view.message}
        onRetry={() => void refresh()}
      />
    );
  }

  const summary = performance.data;
  const performanceState: "loading" | "ready" | "error" = performance.loading
    ? "loading"
    : performance.error || !summary
      ? "error"
      : "ready";
  const adminName = summary?.team.adminName ?? null;
  const memberCount = summary?.team.memberCount ?? null;
  const activeMemberCount = summary?.team.activeMemberCount ?? null;
  const navMemberCount = memberCount ?? (members.data ? members.data.data.length : null);

  const openEdit = () => {
    setFormError(null);
    setEditing(true);
  };

  const openReassign = () => {
    setReassignError(null);
    setReassignOpen(true);
  };

  const openAssign = () => {
    setAssignError(null);
    setAssignOpen(true);
  };

  return (
    <div
      className="@container flex w-full min-w-0 grow flex-col gap-3.5 text-ink"
      data-team-detail=""
    >
      <TeamDetailHeader
        team={team}
        viewer={viewer}
        adminName={adminName}
        memberCount={memberCount}
        summaryLoading={performanceState === "loading"}
        onEdit={openEdit}
        onReassign={openReassign}
        onAssign={openAssign}
      />

      <TeamOverviewBand
        team={team}
        data={summary}
        state={performanceState}
        onRetry={() => void performance.refresh()}
      />

      <TeamDetailNav teamId={team.id} memberCount={navMemberCount} />

      <div
        className="grid min-w-0 grid-cols-1 gap-3.5 @min-[64rem]:flex-auto @min-[64rem]:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]"
        data-team-row="primary"
      >
        <TeamInformationPanel
          team={team}
          adminName={adminName}
          memberCount={memberCount}
          activeMemberCount={activeMemberCount}
          state={performanceState}
          canEdit={canEditTeam(viewer)}
          onEdit={openEdit}
        />
        <TeamMembersPanel
          data={members.data}
          loading={members.loading}
          error={Boolean(members.error)}
          onRetry={() => void members.refresh()}
          memberCount={memberCount}
          canAddMember={canAssignMemberToTeam(viewer)}
          onAddMember={openAssign}
        />
      </div>

      <div
        className="grid min-w-0 grid-cols-1 gap-3.5 @min-[64rem]:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]"
        data-team-row="insights"
      >
        <TeamObjectivesPanel
          workspace={workspace.data}
          loading={workspace.loading}
          error={Boolean(workspace.error)}
          onRetry={() => void workspace.refresh()}
        />
        <div className="grid min-w-0 grid-cols-1 gap-3.5 @min-[52rem]:grid-cols-2">
          <TeamPerformancePanel
            data={summary}
            state={performanceState}
            onRetry={() => void performance.refresh()}
          />
          <TeamAdminPanel
            adminName={adminName}
            memberCount={memberCount}
            activeMemberCount={activeMemberCount}
            state={performanceState}
            canReassign={canReassignTeamAdmin(viewer)}
            onReassign={openReassign}
            onRetry={() => void performance.refresh()}
          />
        </div>
      </div>

      <Modal
        open={editing}
        title="Rename Team"
        description="Only the Team name is changed here."
        onClose={() => !updatePending && setEditing(false)}
      >
        <TeamForm
          mode="edit"
          team={team}
          pending={updatePending}
          error={formError}
          onSubmit={handleUpdate}
          onCancel={() => setEditing(false)}
        />
      </Modal>

      <ReassignAdminDialog
        team={reassignOpen && canReassignTeamAdmin(viewer) ? team : null}
        pending={reassignPending}
        error={reassignError}
        onSubmit={handleReassign}
        onClose={() => !reassignPending && setReassignOpen(false)}
      />

      <AssignMemberDialog
        team={assignOpen && canAssignMemberToTeam(viewer) ? team : null}
        pending={assignPending}
        error={assignError}
        onSubmit={handleAssign}
        onClose={() => !assignPending && setAssignOpen(false)}
      />
    </div>
  );
};
