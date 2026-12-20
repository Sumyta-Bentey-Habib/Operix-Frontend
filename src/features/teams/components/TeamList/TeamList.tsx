"use client";

import { useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/context/AuthContext";
import { canCreateTeam } from "@/lib/auth/permissions";
import { teamApi } from "../../api/team.api";
import { useTeamDirectory } from "../../hooks/use-team-directory";
import type { CreateTeamInput, Team, UpdateTeamInput } from "../../types/team.types";
import { AdminPicker } from "../AdminPicker";
import { getTeamErrorView } from "../team-errors";
import { ReassignAdminDialog } from "../ReassignAdminDialog";
import { TeamForm } from "../TeamForm";
import { TeamGlyph, TeamTable, teamControl, teamPanel } from "../TeamTable/TeamTable";

type WorkloadFilter = "ALL" | "ACTIVE" | "NO_ACTIVE" | "OVERDUE";
type StatusFilter = "ALL" | "AT_RISK" | "ON_TRACK";

const PAGE_SIZE = 4;

export const TeamList = () => {
  const { viewer } = useAuth();
  const [search, setSearch] = useState("");
  const [workloadFilter, setWorkloadFilter] = useState<WorkloadFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const query = search.trim().toLocaleLowerCase();
  const hasActiveFilters = Boolean(query) || workloadFilter !== "ALL" || statusFilter !== "ALL";
  const { rows, meta, totals, scope, page, loading, error, setPage, refresh } = useTeamDirectory(
    1,
    PAGE_SIZE,
    { fetchAll: hasActiveFilters },
  );
  const ready = !loading && !error;
  const [creating, setCreating] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState("");
  const [createPending, setCreatePending] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [updatePending, setUpdatePending] = useState(false);
  const [reassignTeam, setReassignTeam] = useState<Team | null>(null);
  const [reassignPending, setReassignPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reassignError, setReassignError] = useState<string | null>(null);

  const filteredTeams = rows.filter((team) => {
    const matchesQuery =
      !query ||
      [team.name, team.adminName].some((value) => value?.toLocaleLowerCase().includes(query));
    const matchesWorkload =
      workloadFilter === "ALL" ||
      (workloadFilter === "ACTIVE" && team.activeTasks > 0) ||
      (workloadFilter === "NO_ACTIVE" && team.activeTasks === 0) ||
      (workloadFilter === "OVERDUE" && team.overdueTasks > 0);
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "AT_RISK" && team.overdueTasks > 0) ||
      (statusFilter === "ON_TRACK" && team.overdueTasks === 0);
    return matchesQuery && matchesWorkload && matchesStatus;
  });

  const filteredTotalPages = hasActiveFilters
    ? filteredTeams.length === 0
      ? 0
      : Math.ceil(filteredTeams.length / PAGE_SIZE)
    : meta.totalPages;
  const safePage = hasActiveFilters ? Math.min(page, Math.max(filteredTotalPages, 1)) : meta.page;
  const visibleTeams = hasActiveFilters
    ? filteredTeams.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
    : rows;
  const displayMeta = hasActiveFilters
    ? {
        page: safePage,
        limit: PAGE_SIZE,
        total: filteredTeams.length,
        totalPages: filteredTotalPages,
      }
    : meta;

  useEffect(() => {
    if (!hasActiveFilters) return;
    const lastPage = Math.max(filteredTotalPages, 1);
    if (page > lastPage) setPage(lastPage);
  }, [filteredTotalPages, hasActiveFilters, page, setPage]);

  if (!viewer) return null;

  const scopeNote = scope === "ORGANIZATION" ? "Across the organization" : "Your assigned Teams";
  const metrics = [
    {
      label: "Total Teams",
      value: ready ? totals.teamCount : undefined,
      note: scopeNote,
      icon: "people",
    },
    {
      label: "Team Members",
      value: ready ? totals.memberCount : undefined,
      note: "Across all Teams in scope",
      icon: "people",
    },
    {
      label: "Active Tasks",
      value: ready ? totals.activeTasks : undefined,
      note: "Non-terminal tasks",
      icon: "active",
    },
    {
      label: "At Risk Teams",
      value: ready ? totals.teamsAtRisk : undefined,
      note: "Teams with overdue work",
      icon: "overdue",
    },
  ] as const;

  const handleCreate = async (input: CreateTeamInput | UpdateTeamInput) => {
    if (createPending || !canCreateTeam(viewer)) return;
    setCreatePending(true);
    setFormError(null);

    try {
      await teamApi.create(input as CreateTeamInput);
      setCreating(false);
      setSelectedAdminId("");
      await refresh();
    } catch (createError) {
      setFormError(getTeamErrorView(createError).message);
    } finally {
      setCreatePending(false);
    }
  };

  const handleUpdate = async (input: CreateTeamInput | UpdateTeamInput) => {
    if (!editingTeam || updatePending || Object.keys(input).length === 0) return;
    setUpdatePending(true);
    setFormError(null);

    try {
      await teamApi.update(editingTeam.id, input as UpdateTeamInput);
      setEditingTeam(null);
      await refresh();
    } catch (updateError) {
      setFormError(getTeamErrorView(updateError).message);
    } finally {
      setUpdatePending(false);
    }
  };

  const handleReassign = async (adminId: string) => {
    if (!reassignTeam || reassignPending || reassignTeam.adminId === adminId) return;
    setReassignPending(true);
    setReassignError(null);

    try {
      await teamApi.reassignAdmin(reassignTeam.id, { adminId });
      setReassignTeam(null);
      await refresh();
    } catch (reassignUpdateError) {
      setReassignError(getTeamErrorView(reassignUpdateError).message);
    } finally {
      setReassignPending(false);
    }
  };

  return (
    <section className="@container flex w-full min-w-0 grow flex-col gap-2 text-ink lg:-mt-1.5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl leading-tight font-bold text-balance">
            Teams{" "}
            <span className="text-brand">
              <TeamGlyph size={25} />
            </span>
          </h1>
          <p className="mt-0.5 text-sm text-pretty text-ink-secondary">
            Create and manage Teams, leads, members and workload in your authorized scope.
          </p>
        </div>
        {canCreateTeam(viewer) && (
          <button
            type="button"
            className="inline-flex min-h-9 items-center gap-2 rounded-[9px] border border-brand bg-linear-to-br from-brand to-brand-hover px-3 text-sm font-semibold text-ink-onbrand hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            onClick={() => {
              setFormError(null);
              setSelectedAdminId("");
              setCreating(true);
            }}
          >
            <span aria-hidden="true">＋</span>Create Team
          </button>
        )}
      </header>

      <dl
        aria-label="Team metrics"
        className="grid grid-cols-2 gap-2.5 @min-[66rem]:grid-cols-4 @min-[66rem]:gap-3.5"
      >
        {metrics.map(({ label, value, note, icon }, index) => (
          <div
            key={label}
            className={`relative flex min-h-[103px] min-w-0 items-center gap-2.5 overflow-hidden rounded-[12px] border px-3.5 py-3 @min-[48rem]:min-h-[124px] @min-[48rem]:gap-[18px] @min-[48rem]:px-[18px] ${
              index === 0
                ? "border-brand bg-linear-to-br from-brand-soft to-elevated dark:from-[#321719] dark:to-[#221114] dark:shadow-[inset_0_0_16px_#7a1c25,0_0_10px_rgba(232,50,62,0.18)]"
                : teamPanel
            }`}
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand [&_svg]:size-5 @min-[48rem]:size-[56px] @min-[48rem]:[&_svg]:size-8">
              <TeamGlyph kind={icon} size={24} />
            </span>
            <div className="min-w-0">
              <dt className="text-xs leading-tight font-semibold text-ink @min-[48rem]:text-[0.9rem]">
                {label}
              </dt>
              <dd className="mt-1 text-2xl leading-none font-bold tabular-nums text-ink @min-[48rem]:text-[2rem]">
                {value?.toLocaleString() ?? "—"}
              </dd>
              <dd className="mt-1 text-[11px] leading-tight text-ink-secondary">
                {value === undefined ? (loading ? "Loading…" : "Unavailable") : note}
              </dd>
            </div>
          </div>
        ))}
      </dl>

      <div
        role="group"
        aria-label="Team directory filters"
        className="flex min-w-0 flex-wrap items-center gap-2"
      >
        <div className="relative w-full min-w-0 sm:w-80">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
          >
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.6-3.6" />
            </svg>
          </span>
          <input
            type="search"
            aria-label="Search Teams"
            placeholder="Search by Team name or Admin"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className={`${teamControl} w-full pl-9 font-normal`}
          />
        </div>
        <GlideSelect
          ariaLabel="Filter Team workload"
          value={workloadFilter}
          onChange={(next) => {
            setWorkloadFilter(next as WorkloadFilter);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "Workload: All" },
            { value: "ACTIVE", label: "Has active tasks" },
            { value: "NO_ACTIVE", label: "No active tasks" },
            { value: "OVERDUE", label: "Has overdue tasks" },
          ]}
          variant="field"
          size="auto"
          triggerClassName="min-h-9 rounded-[9px] px-2.5 text-sm font-medium text-ink"
        />
        <GlideSelect
          ariaLabel="Filter Team status"
          value={statusFilter}
          onChange={(next) => {
            setStatusFilter(next as StatusFilter);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "Status: All" },
            { value: "AT_RISK", label: "At risk (overdue work)" },
            { value: "ON_TRACK", label: "On track (no overdue)" },
          ]}
          variant="field"
          size="auto"
          triggerClassName="min-h-9 rounded-[9px] px-2.5 text-sm font-medium text-ink"
        />
        {(query || workloadFilter !== "ALL" || statusFilter !== "ALL") && (
          <button
            type="button"
            className={teamControl}
            onClick={() => {
              setSearch("");
              setWorkloadFilter("ALL");
              setStatusFilter("ALL");
              setPage(1);
            }}
          >
            Reset
          </button>
        )}
      </div>

      {loading && (
        <div className={teamPanel}>
          <LoadingState message="Loading Teams..." />
        </div>
      )}
      {error && !loading && (
        <div className={teamPanel}>
          <ErrorState message={getTeamErrorView(error).message} onRetry={() => void refresh()} />
        </div>
      )}
      {ready && visibleTeams.length === 0 && (
        <div className={teamPanel}>
          <EmptyState
            title="No Teams found"
            message={
              hasActiveFilters
                ? "No Teams match these filters. Clear the filters to see all Teams."
                : "No Teams are available in this scope yet."
            }
          />
        </div>
      )}
      {ready && visibleTeams.length > 0 && (
        <TeamTable
          teams={visibleTeams}
          viewer={viewer}
          onEdit={(team) => {
            setFormError(null);
            setEditingTeam(team);
          }}
          onReassign={(team) => {
            setReassignError(null);
            setReassignTeam(team);
          }}
        />
      )}
      {ready && displayMeta.total > 0 && (
        <div data-team-pagination="" className="shrink-0">
          <Pagination meta={displayMeta} onPageChange={setPage} disabled={loading} />
        </div>
      )}

      {canCreateTeam(viewer) && (
        <Modal
          open={creating}
          title="Create Team"
          description="Create a Team with an active Admin. The backend validates Admin status again."
          onClose={() => !createPending && setCreating(false)}
        >
          <TeamForm
            mode="create"
            adminId={selectedAdminId}
            pending={createPending}
            error={formError}
            onSubmit={handleCreate}
            onCancel={() => setCreating(false)}
          >
            <AdminPicker
              selectedAdminId={selectedAdminId}
              onSelect={(admin) => setSelectedAdminId(admin.id)}
            />
          </TeamForm>
        </Modal>
      )}

      <Modal
        open={Boolean(editingTeam)}
        title="Rename Team"
        description="Only the Team name is changed here. Admin reassignment uses a separate command."
        onClose={() => !updatePending && setEditingTeam(null)}
      >
        {editingTeam && (
          <TeamForm
            mode="edit"
            team={editingTeam}
            pending={updatePending}
            error={formError}
            onSubmit={handleUpdate}
            onCancel={() => setEditingTeam(null)}
          />
        )}
      </Modal>

      <ReassignAdminDialog
        team={reassignTeam}
        pending={reassignPending}
        error={reassignError}
        onSubmit={handleReassign}
        onClose={() => !reassignPending && setReassignTeam(null)}
      />
    </section>
  );
};
