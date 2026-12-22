import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BulkRecipientPicker } from "@/features/tasks/components/TaskForm/BulkRecipientPicker";
import type { BulkRecipientOption } from "@/features/tasks/types/task.types";

const mocks = vi.hoisted(() => ({ getRecipientOptions: vi.fn() }));

vi.mock("@/features/tasks/api/task.api", () => ({
  taskApi: { getRecipientOptions: mocks.getRecipientOptions },
}));

const option: BulkRecipientOption = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  name: "Member One",
  role: "MEMBER",
  team: { id: "team-1", name: "Team One" },
  designation: "Operations",
};

describe("BulkRecipientPicker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getRecipientOptions.mockResolvedValue([option]);
  });

  it("loads eligible individuals and toggles selection through checkboxes", async () => {
    const onChange = vi.fn();
    render(<BulkRecipientPicker scope="GLOBAL" teamId={null} selected={[]} onChange={onChange} />);

    const checkbox = await screen.findByRole("checkbox");
    expect(screen.getByText("Member One")).toBeInTheDocument();
    expect(screen.getByText(/Member · Operations · Team One/)).toBeInTheDocument();

    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledWith([option]);
  });

  it("shows selected chips with removal and asks for a Team when scope is TEAM", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <BulkRecipientPicker scope="TEAM" teamId={null} selected={[]} onChange={onChange} />,
    );
    expect(screen.getByText(/Select a Team before choosing/i)).toBeInTheDocument();
    expect(mocks.getRecipientOptions).not.toHaveBeenCalled();

    rerender(
      <BulkRecipientPicker scope="GLOBAL" teamId={null} selected={[option]} onChange={onChange} />,
    );
    await waitFor(() => expect(mocks.getRecipientOptions).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Remove Member One" }));
    expect(onChange).toHaveBeenCalledWith([]);
  });
});
