import { describe, expect, it } from "vitest";
import {
  formatBulkRecipientSummary,
  formatBulkReviewerSummary,
  getBulkRecipientGuidance,
} from "@/features/tasks/utils/bulk-recipient-guidance";

const counts = (overrides: Partial<Parameters<typeof formatBulkRecipientSummary>[0]> = {}) => ({
  admins: 1,
  members: 2,
  teamlessMembers: 0,
  eligible: 3,
  blocked: 0,
  ...overrides,
});

describe("bulk recipient guidance", () => {
  it("mentions Teamless Members when present", () => {
    expect(formatBulkRecipientSummary(counts())).toBe("1 Admin and 2 Members");
    expect(formatBulkRecipientSummary(counts({ teamlessMembers: 1 }))).toBe(
      "1 Admin and 2 Members, including 1 Teamless Member",
    );
  });

  it("summarizes bounded reviewers and truncation", () => {
    expect(formatBulkReviewerSummary([{ recipientCount: 2 }, { recipientCount: 1 }], false)).toBe(
      "2 independent reviewers will review 3 Tasks.",
    );
    expect(formatBulkReviewerSummary([{ recipientCount: 1 }], true)).toContain(
      "some reviewers are not shown",
    );
  });

  it("guides the independent reviewer failure", () => {
    const guidance = getBulkRecipientGuidance({
      reason: "INDEPENDENT_REVIEWER_UNAVAILABLE",
      counts: counts({ eligible: 1, blocked: 1 }),
    });

    expect(guidance.tone).toBe("warning");
    expect(guidance.title).toMatch(/independent reviewer/i);
    expect(guidance.message).toMatch(/Super Admin reviewer/i);
  });

  it("keeps the Teamless Member message reachable for TEAM audiences", () => {
    const guidance = getBulkRecipientGuidance({
      reason: "MEMBER_WITHOUT_ACTIVE_REVIEWER",
      counts: counts({ eligible: 0, blocked: 1 }),
    });

    expect(guidance.title).toMatch(/without an active Team Admin/i);
  });
});
