"use client";

import { useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/context/AuthContext";
import { useTeams } from "@/features/teams/hooks/use-teams";
import { canChangeMemberStatus } from "@/lib/auth/permissions";
import type { UserStatus } from "@/types/auth";
import { memberApi } from "../../api/member.api";
import { useMembers } from "../../hooks/use-members";
import type { Member, UpdateMemberInput } from "../../types/member.types";
import { getMemberErrorView } from "../member-errors";
import { MemberForm } from "../MemberForm";
import { MemberStatusDialog } from "../MemberStatusDialog";
import { MemberTable } from "../MemberTable";
import {
  countMemberStatuses,
  directoryPanel,
  MemberAnalytics,
  MemberMetricCards,
  PeopleIcon,
} from "./MemberDirectoryMetrics";

type FieldErrors = Partial<Record<"email" | "employeeId" | "form", string>>;

export const MemberList = () => {
  const { viewer } = useAuth();
  const [team, setTeam] = useState<{ id: string; name: string } | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "">("");
  const { members, meta, loading, error, setPage, refresh } = useMembers(1, 20, team?.id ?? null);
  const teams = useTeams();
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [updatePending, setUpdatePending] = useState(false);
  const [statusMember, setStatusMember] = useState<Member | null>(null);
  const [statusPending, setStatusPending] = useState(false);
  const [formErrors, setFormErrors] = useState<FieldErrors>({});
  const [statusError, setStatusError] = useState<string | null>(null);

  if (!viewer) return null;

  const ready = !loading && !error;
  const loadedMembers = ready ? members : [];
  const counts = ready ? countMemberStatuses(members) : null;
  const query = search.trim().toLocaleLowerCase();
  const visibleMembers = loadedMembers.filter(
    (member) =>
      (!statusFilter || member.status === statusFilter) &&
      (!query ||
        [member.name, member.email, member.employeeId].some((value) =>
          value?.toLocaleLowerCase().includes(query),
        )),
  );
  const hasLocalFilter = Boolean(query || statusFilter);
  const filterControl =
    "min-h-[39px] min-w-0 rounded-[9px] border border-line bg-field px-3 text-sm text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

  const handleUpdate = async (input: UpdateMemberInput) => {
    if (!editingMember || updatePending || Object.keys(input).length === 0) return;
    setUpdatePending(true);
    setFormErrors({});

    try {
      await memberApi.update(editingMember.id, input as UpdateMemberInput);
      setEditingMember(null);
      await refresh();
    } catch (updateError) {
      const view = getMemberErrorView(updateError);
      setFormErrors(view.field ? { [view.field]: view.message } : { form: view.message });
    } finally {
      setUpdatePending(false);
    }
  };

  const handleStatus = async (status: UserStatus) => {
    if (
      !statusMember ||
      statusPending ||
      statusMember.status === status ||
      !canChangeMemberStatus(viewer)
    ) {
      return;
    }
    setStatusPending(true);
    setStatusError(null);

    try {
      await memberApi.updateStatus(statusMember.id, { status });
      setStatusMember(null);
      await refresh();
    } catch (statusUpdateError) {
      setStatusError(getMemberErrorView(statusUpdateError).message);
    } finally {
      setStatusPending(false);
    }
  };

  return (
    <section className="@container flex w-full min-w-0 grow flex-col text-ink lg:-mt-1.5">
      <header>
        <h1 className="flex items-center gap-3.5 text-[1.75rem] leading-tight font-bold text-balance">
          Members{" "}
          <span className="text-brand">
            <PeopleIcon size={32} />
          </span>
        </h1>
        <p className="mt-0.5 text-[0.95rem] text-pretty text-ink-secondary">
          View and manage Member profiles and account statuses within your authorized scope.
        </p>
      </header>
      <MemberMetricCards
        total={ready ? meta.total : null}
        counts={counts}
        filteredByTeam={Boolean(team)}
      />

      {/*
       * UI-LAYOUT-G1: the two-column row takes the height the page leaves under
       * the KPI band, and its stretch alignment hands that height to the right
       * rail. The directory column keeps its own content height, so member rows
       * and pagination stay compact instead of stretching to fill.
       */}
      <div className="mt-6 grid min-h-0 flex-1 items-stretch gap-4 @min-[66rem]:grid-cols-[minmax(0,3.65fr)_minmax(16rem,1fr)] @min-[66rem]:gap-x-[22px]">
        <div className="flex min-w-0 flex-col gap-3">
          <div
            role="group"
            aria-label="Member filters"
            className="flex min-w-0 flex-wrap items-center gap-2"
          >
            <input
              type="search"
              aria-label="Search Members on this page"
              placeholder="Search this page by name, email, or ID"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={`${filterControl} w-full grow sm:w-auto sm:basis-64`}
            />
            <GlideSelect
              ariaLabel="Filter account status on this page"
              value={statusFilter}
              onChange={(next) => setStatusFilter(next as UserStatus | "")}
              options={[
                { value: "", label: "Status: All" },
                { value: "ACTIVE", label: "Active" },
                { value: "INACTIVE", label: "Inactive" },
                { value: "SUSPENDED", label: "Suspended" },
              ]}
              variant="field"
              size="auto"
              className="w-full min-w-0 sm:w-auto"
              triggerClassName="min-h-[39px] w-full min-w-0 rounded-[9px] px-3 text-sm text-ink sm:w-auto sm:min-w-[8.5rem]"
            />
            <GlideSelect
              ariaLabel="Eligible Team Members"
              value={team?.id ?? ""}
              disabled={teams.loading || Boolean(teams.error)}
              onChange={(next) => setTeam(teams.teams.find(({ id }) => id === next) ?? null)}
              options={[
                { value: "", label: "Team: All" },
                ...(team && !teams.teams.some(({ id }) => id === team.id)
                  ? [{ value: team.id, label: team.name }]
                  : []),
                ...teams.teams.map(({ id, name }) => ({ value: id, label: name })),
              ]}
              variant="field"
              size="auto"
              className="w-full min-w-0 max-w-full sm:w-auto"
              triggerClassName="min-h-[39px] w-full min-w-0 rounded-[9px] px-3 text-sm text-ink sm:w-auto sm:min-w-[9.5rem] sm:max-w-48"
            />
            {(hasLocalFilter || team) && (
              <button
                type="button"
                className={`${filterControl} hover:bg-hover`}
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
                  setTeam(null);
                }}
              >
                Reset
              </button>
            )}
            {teams.error && (
              <button
                type="button"
                className={`${filterControl} hover:bg-hover`}
                onClick={() => void teams.refresh()}
              >
                Retry Team options
              </button>
            )}
          </div>
          {teams.meta.totalPages > 1 && (
            <nav
              aria-label="Team options pagination"
              className="[&>div]:flex-wrap [&>div]:gap-2 [&>div]:pt-0"
            >
              <Pagination meta={teams.meta} onPageChange={teams.setPage} disabled={teams.loading} />
            </nav>
          )}
          {team && (
            <p className="text-xs text-ink-secondary">
              Team filter shows eligible active Members in the selected Team.
            </p>
          )}
          <section
            aria-label="Member directory"
            className={`${directoryPanel} mt-3 flex min-w-0 flex-col overflow-hidden`}
          >
            {loading && (
              <div className="p-3">
                <LoadingState message="Loading Members..." />
              </div>
            )}
            {error && !loading && (
              <div className="p-3">
                <ErrorState
                  message={getMemberErrorView(error).message}
                  onRetry={() => void refresh()}
                />
              </div>
            )}
            {ready && (
              <>
                <MemberTable
                  members={visibleMembers}
                  viewer={viewer}
                  onEdit={(member) => {
                    setFormErrors({});
                    setEditingMember(member);
                  }}
                  onChangeStatus={(member) => {
                    setStatusError(null);
                    setStatusMember(member);
                  }}
                />
                {visibleMembers.length === 0 && (
                  <div className="grid place-items-center p-3 [&>div]:gap-2! [&>div]:py-4!">
                    <EmptyState
                      title="No Members found"
                      message={
                        hasLocalFilter
                          ? "No Members on this page match. Clear the filters or try another page."
                          : "No Members are available in this scope yet."
                      }
                    />
                  </div>
                )}
                {meta.total > 0 && (
                  <nav
                    aria-label="Member directory pagination"
                    className="border-t border-line-subtle px-3.5 py-2 [&_button]:min-h-8! [&_button]:rounded-[8px]! [&_button]:px-3! [&_button]:py-1! [&_button]:text-xs! [&_p]:text-xs! [&_span]:text-xs! [&>div]:flex-wrap [&>div]:gap-2 [&>div]:pt-0!"
                  >
                    <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
                  </nav>
                )}
              </>
            )}
          </section>
        </div>
        <MemberAnalytics
          members={loadedMembers}
          counts={counts}
          unavailable={loading ? "Loading Member metrics…" : "Member metrics are unavailable."}
        />
      </div>

      <Modal
        open={Boolean(editingMember)}
        title="Edit Member"
        description="Update safe Member profile fields for your role."
        onClose={() => !updatePending && setEditingMember(null)}
      >
        {editingMember && (
          <MemberForm
            mode="edit"
            viewerRole={viewer.role}
            member={editingMember}
            pending={updatePending}
            fieldErrors={formErrors}
            onSubmit={handleUpdate}
            onCancel={() => setEditingMember(null)}
          />
        )}
      </Modal>

      <MemberStatusDialog
        member={canChangeMemberStatus(viewer) ? statusMember : null}
        pending={statusPending}
        error={statusError}
        onSubmit={handleStatus}
        onClose={() => !statusPending && setStatusMember(null)}
      />
    </section>
  );
};
