import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewMessageDialog } from "@/features/connect/components/NewMessageDialog/NewMessageDialog";
import type { ChatRecipient } from "@/features/connect/types/connect.types";

const listRecipients = vi.fn();
const createDirectConversation = vi.fn();

vi.mock("@/features/connect/api/connect.api", () => ({
  connectApi: {
    listRecipients: (...args: unknown[]) => listRecipients(...args),
    createDirectConversation: (...args: unknown[]) => createDirectConversation(...args),
  },
}));

const recipient: ChatRecipient = {
  id: "peer-1",
  name: "Sara Das",
  role: "MEMBER",
  team: { id: "team-1", name: "Operations" },
  dmEligible: true,
};

describe("NewMessageDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("lists only backend-provided recipients and opens the conversation", async () => {
    listRecipients.mockResolvedValue({
      data: [recipient, { ...recipient, id: "peer-2", name: "Rahul Das", dmEligible: false }],
      meta: { limit: 20, hasMore: false },
    });
    createDirectConversation.mockResolvedValue({
      conversation: { id: "conv-9" },
      created: false,
    });

    const onStarted = vi.fn();
    const onClose = vi.fn();
    render(<NewMessageDialog open onClose={onClose} onStarted={onStarted} />);

    expect(await screen.findByText("Sara Das")).toBeInTheDocument();
    expect(listRecipients).toHaveBeenCalledWith(
      { search: undefined, limit: 20 },
      expect.objectContaining({ signal: expect.anything() }),
    );

    fireEvent.click(screen.getByText("Sara Das").closest("button") as HTMLElement);

    await waitFor(() => expect(onStarted).toHaveBeenCalledWith("conv-9"));
    expect(onClose).toHaveBeenCalled();
  });

  it("does not start a conversation with an ineligible row", async () => {
    listRecipients.mockResolvedValue({
      data: [{ ...recipient, dmEligible: false }],
      meta: { limit: 20, hasMore: false },
    });

    render(<NewMessageDialog open onClose={vi.fn()} onStarted={vi.fn()} />);

    const button = (await screen.findByText("Sara Das")).closest("button") as HTMLButtonElement;
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(createDirectConversation).not.toHaveBeenCalled();
  });

  it("shows the empty state instead of inventing people", async () => {
    listRecipients.mockResolvedValue({ data: [], meta: { limit: 20, hasMore: false } });

    render(<NewMessageDialog open onClose={vi.fn()} onStarted={vi.fn()} />);

    expect(
      await screen.findByText(/No eligible people are available to message/i),
    ).toBeInTheDocument();
  });

  it("does not fetch while closed", () => {
    render(<NewMessageDialog open={false} onClose={vi.fn()} onStarted={vi.fn()} />);

    expect(listRecipients).not.toHaveBeenCalled();
  });
});
