import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ActivityMetadata } from "@/features/activities/components/ActivityMetadata/ActivityMetadata";

describe("ActivityMetadata", () => {
  it("renders generic nested metadata safely", () => {
    render(
      <ActivityMetadata
        metadata={{
          taskId: "task-1",
          version: 2,
          nested: { previousStatus: "SUBMITTED" },
          tags: ["workflow"],
        }}
      />,
    );

    expect(screen.getByText("taskId")).toBeInTheDocument();
    expect(screen.getByText("task-1")).toBeInTheDocument();
    expect(screen.getByText('{"previousStatus":"SUBMITTED"}')).toBeInTheDocument();
    expect(screen.getByText('["workflow"]')).toBeInTheDocument();
  });

  it("renders an explicit empty message for null and empty object metadata", () => {
    const { rerender } = render(<ActivityMetadata metadata={null} />);
    expect(screen.getByText("No metadata.")).toBeInTheDocument();

    rerender(<ActivityMetadata metadata={{}} />);
    expect(screen.getByText("No metadata.")).toBeInTheDocument();
  });

  it("renders primitive metadata safely", () => {
    render(<ActivityMetadata metadata="raw-value" />);
    expect(screen.getByText("raw-value")).toBeInTheDocument();
  });
});
