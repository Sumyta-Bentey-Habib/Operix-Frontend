import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { AiSummaryPanel } from "@/features/connect/components/AiSummaryPanel/AiSummaryPanel";
import type { ChatSummaryResponse } from "@/features/connect/types/connect.types";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const summarizeMock = vi.fn();

vi.mock("@/features/connect/api/connect.api", () => ({
  connectApi: {
    summarizeConversation: (...args: unknown[]) => summarizeMock(...args),
  },
}));

const summaryFixture: ChatSummaryResponse = {
  conversationId: "11111111-1111-4111-8111-111111111111",
  range: "LAST_50",
  isEmpty: false,
  window: { from: null, to: null },
  messages: {
    count: 12,
    truncated: true,
    firstSequence: "1",
    lastSequence: "12",
    firstMessageAt: "2026-12-14T08:00:00.000Z",
    lastMessageAt: "2026-12-14T09:00:00.000Z",
    limits: { maxMessages: 200, maxCharacters: 20000 },
  },
  summary: "The team reviewed inventory reconciliation.",
  highlights: ["Inventory reconciliation completed."],
  actionItems: [
    {
      action: "Confirm the vendor follow-up",
      ownerMentioned: "Sara",
      dueDateMentioned: "3 PM",
      sourceSequences: ["4", "5"],
    },
  ],
  limitations: ["AI summaries are advisory only."],
  meta: { provider: "gemini", model: "gemini-test", attempts: 1, latencyMs: 120 },
};

describe("AiSummaryPanel", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("requests a summary only when the user asks and renders real fields", async () => {
    summarizeMock.mockResolvedValue(summaryFixture);

    render(<AiSummaryPanel conversationId="11111111-1111-4111-8111-111111111111" focusToken={0} />);

    expect(summarizeMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Generate summary" }));

    expect(
      await screen.findByText("The team reviewed inventory reconciliation."),
    ).toBeInTheDocument();
    expect(screen.getByText("Inventory reconciliation completed.")).toBeInTheDocument();
    expect(screen.getByText("Confirm the vendor follow-up")).toBeInTheDocument();
    expect(screen.getByText(/Owner mentioned: Sara/)).toBeInTheDocument();
    expect(screen.getByText("AI summaries are advisory only.")).toBeInTheDocument();
    expect(screen.getByText("Input truncated to the backend limits")).toBeInTheDocument();
    expect(summarizeMock).toHaveBeenCalledTimes(1);
    expect(summarizeMock).toHaveBeenCalledWith("11111111-1111-4111-8111-111111111111", {
      range: "LAST_50",
    });
  });

  it("maps AI_DISABLED without retrying the request", async () => {
    summarizeMock.mockRejectedValue(
      new OperixApiError("disabled", { status: 503, code: "AI_DISABLED", details: null }),
    );

    render(<AiSummaryPanel conversationId="conversation-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Generate summary" }));

    expect(
      await screen.findByText(/AI summaries are disabled on this deployment/i),
    ).toBeInTheDocument();
    expect(summarizeMock).toHaveBeenCalledTimes(1);
  });

  it("reports a cooldown delay from the error details", async () => {
    summarizeMock.mockRejectedValue(
      new OperixApiError("cooldown", {
        status: 429,
        code: "CONNECT_SUMMARY_COOLDOWN",
        details: { retryAfter: 12 },
      }),
    );

    render(<AiSummaryPanel conversationId="conversation-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Generate summary" }));

    expect(await screen.findByText(/Try again in about 12 seconds/i)).toBeInTheDocument();
  });

  it("renders the empty-range result without claiming a summary exists", async () => {
    summarizeMock.mockResolvedValue({
      ...summaryFixture,
      isEmpty: true,
      summary: null,
      highlights: [],
      actionItems: [],
      limitations: [],
      messages: { ...summaryFixture.messages, count: 0, truncated: false },
    });

    render(<AiSummaryPanel conversationId="conversation-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Generate summary" }));

    expect(
      await screen.findByText(/No messages matched this range, so no summary was generated/i),
    ).toBeInTheDocument();
  });

  it("requires both custom bounds before enabling generation", () => {
    render(<AiSummaryPanel conversationId="conversation-1" />);
    selectGlideOption(screen.getByLabelText("Range"), "Custom range");

    expect(screen.getByRole("button", { name: "Generate summary" })).toBeDisabled();
    expect(screen.getByText(/Choose both dates/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-12-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-12-02" } });

    expect(screen.getByRole("button", { name: "Generate summary" })).toBeEnabled();
  });

  it("keeps the button disabled without a conversation", async () => {
    render(<AiSummaryPanel conversationId={null} />);

    const button = screen.getByRole("button", { name: "Generate summary" });
    expect(button).toBeDisabled();
    expect(screen.getByText(/Select a conversation you can read/i)).toBeInTheDocument();
    await waitFor(() => expect(summarizeMock).not.toHaveBeenCalled());
  });
});
