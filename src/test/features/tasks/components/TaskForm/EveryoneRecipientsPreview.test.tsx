import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EveryoneRecipientsPreview } from "@/features/tasks/components/TaskForm/EveryoneRecipientsPreview";
import type { BulkRecipientPreviewResponse } from "@/features/tasks/types/task.types";

const eligiblePreview = (): BulkRecipientPreviewResponse => ({
  scope: "GLOBAL",
  team: null,
  eligibility: {
    status: "ELIGIBLE",
    reason: null,
    counts: {
      admins: 1,
      members: 2,
      teamlessMembers: 1,
      eligible: 3,
      blocked: 0,
    },
    blocked: [],
    blockedTruncated: false,
  },
  reviewers: [
    { id: "chief-public", role: "SUPER_ADMIN", recipientCount: 2 },
    { id: "admin-public", role: "ADMIN", recipientCount: 1 },
  ],
  reviewersTruncated: false,
});

describe("EveryoneRecipientsPreview", () => {
  it("summarizes Teamless Members and independent reviewers", () => {
    render(
      <EveryoneRecipientsPreview
        scope="GLOBAL"
        teamSelected
        status="ready"
        data={eligiblePreview()}
        message={null}
      />,
    );

    expect(screen.getByText(/including 1 Teamless Member/i)).toBeInTheDocument();
    expect(screen.getByText(/2 independent reviewers will review 3 Tasks/i)).toBeInTheDocument();
  });

  it("explains a missing independent reviewer", () => {
    render(
      <EveryoneRecipientsPreview
        scope="TEAM"
        teamSelected
        status="ready"
        data={{
          scope: "TEAM",
          team: { id: "team-public", name: "Team A" },
          eligibility: {
            status: "BLOCKED",
            reason: "INDEPENDENT_REVIEWER_UNAVAILABLE",
            counts: {
              admins: 1,
              members: 1,
              teamlessMembers: 0,
              eligible: 1,
              blocked: 1,
            },
            blocked: [
              {
                id: "admin-public",
                reason: "NO_INDEPENDENT_REVIEWER",
                teamId: null,
              },
            ],
            blockedTruncated: false,
          },
          reviewers: [],
          reviewersTruncated: false,
        }}
        message={null}
      />,
    );

    expect(screen.getByText(/No independent reviewer available/i)).toBeInTheDocument();
  });

  it("keeps the Team prompt until a Team is chosen", () => {
    render(
      <EveryoneRecipientsPreview
        scope="TEAM"
        teamSelected={false}
        status="idle"
        data={null}
        message={null}
      />,
    );

    expect(screen.getByText(/Select a Team to preview/i)).toBeInTheDocument();
  });
});
