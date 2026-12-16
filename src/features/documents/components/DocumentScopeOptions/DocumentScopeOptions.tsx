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
        icon={<UserIcon size={13} />}
        className="min-w-[138px] flex-1 basis-[150px] max-w-[210px]"
      >
        <option value="">All members</option>
        {members.map((member) => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </DocumentSelectField>

      <DocumentSelectField
        label="Team"
        value={filters.teamId}
        onChange={(value) => onChange((current) => ({ ...current, teamId: value }))}
        icon={<TeamIcon size={13} />}
        className="min-w-[138px] flex-1 basis-[150px] max-w-[210px]"
      >
        <option value="">All teams</option>
        {teams.map((team) => (
          <option key={team.id} value={team.id}>
            {team.name}
          </option>
        ))}
      </DocumentSelectField>
    </>
  );
};
