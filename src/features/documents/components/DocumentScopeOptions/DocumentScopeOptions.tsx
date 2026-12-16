"use client";

import type { Dispatch, SetStateAction } from "react";
import { useMembers } from "@/features/members/hooks/use-members";
import { useTeams } from "@/features/teams/hooks/use-teams";
import type { DocumentFilterState } from "../../types/document.types";
import { DocumentSelectField, TeamIcon, UserIcon } from "../DocumentsPage/DocumentsWorkspaceParts";

interface DocumentScopeOptionsProps {
  filters: DocumentFilterState;
  onChange: Dispatch<SetStateAction<DocumentFilterState>>;
}

export const DocumentScopeOptions = ({ filters, onChange }: DocumentScopeOptionsProps) => {
  const { members } = useMembers();
  const { teams } = useTeams();

  return (
    <>
      <DocumentSelectField
        label="Member"
        value={filters.memberId}
        onChange={(value) => onChange((current) => ({ ...current, memberId: value }))}
        options={[
          { value: "", label: "All members" },
          ...members.map((member) => ({ value: member.id, label: member.name })),
        ]}
        icon={<UserIcon size={13} />}
        className="min-w-[124px] flex-1 basis-[112px]"
      />

      <DocumentSelectField
        label="Team"
        value={filters.teamId}
        onChange={(value) => onChange((current) => ({ ...current, teamId: value }))}
        options={[
          { value: "", label: "All teams" },
          ...teams.map((team) => ({ value: team.id, label: team.name })),
        ]}
        icon={<TeamIcon size={13} />}
        className="min-w-[124px] flex-1 basis-[112px]"
      />
    </>
  );
};
