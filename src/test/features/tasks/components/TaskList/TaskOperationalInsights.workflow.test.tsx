import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TaskOperationalInsights } from "@/features/tasks/components/TaskList/TaskWorkspaceInsights";
import type { PendingReviewItem } from "@/features/submissions/types/review.types";
import type { Task } from "@/features/tasks/types/task.types";

const task = (overrides: Partial<Task>): Task => ({
  id: "task-1",
  referenceCode: "TASK-1",
  title: "Monthly compliance check",
  description: null,
  remarks: null,
  priority: "HIGH",
  status: "ASSIGNED",
  scope: "INDIVIDUAL",
  dueAt: "2099-01-01T09:00:00.000Z",
  startedAt: null,
  completedAt: null,
  cancelledAt: null,
  categoryId: null,
  responsible: { id: "member-1", name: "Member One", role: "MEMBER" },
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
  isOverdue: false,
  ...overrides,
});

const pendingReview = (overrides: Partial<PendingReviewItem> = {}): PendingReviewItem => ({
  submissionId: "submission-1",
  taskId: "task-review-1",
  taskTitle: "Review cold chain report",
  taskStatus: "SUBMITTED",
  priority: "HIGH",
  dueAt: "2099-01-01T09:00:00.000Z",
  team: { id: "team-1", name: "Team One" },
  submittedBy: { id: "member-1", name: "Member One" },
  version: 1,
  editRevision: 0,
  submittedAt: "2026-12-20T09:00:00.000Z",
  ...overrides,
});

describe("TaskOperationalInsights workflow", () => {
  it("groups related bulk child Tasks and links each recipient to its own Task", () => {
    render(
      <TaskOperationalInsights
        tasks={[
          task({
            id: "task-a",
            batchId: "batch-1",
            responsible: { id: "m1", name: "Member One", role: "MEMBER" },
          }),
          task({
            id: "task-b",
            batchId: "batch-1",
            responsible: { id: "m2", name: "Member Two", role: "MEMBER" },
          }),
          task({ id: "task-c", title: "Standalone check", batchId: null }),
        ]}
        overview={null}
        workload={null}
        loading={false}
        failed={false}
      />,
    );

    expect(screen.getByText("Bulk · 2 recipient Tasks")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Monthly compliance check" })[0]).toHaveAttribute(
      "href",
      "/tasks/task-a",
    );
    expect(screen.getByRole("link", { name: "Member One" })).toHaveAttribute(
      "href",
      "/tasks/task-a",
    );
    expect(screen.getByRole("link", { name: "Member Two" })).toHaveAttribute(
      "href",
      "/tasks/task-b",
    );
    expect(screen.getByRole("link", { name: "Standalone check" })).toHaveAttribute(
      "href",
      "/tasks/task-c",
    );
  });

  it("renders an authorized pending review queue with deep links to Submission Detail", () => {
    render(
      <TaskOperationalInsights
        tasks={[]}
        overview={null}
        workload={null}
        loading={false}
        failed={false}
        showPendingReviews
        pendingReviews={[pendingReview()]}
        pendingReviewsLoading={false}
        pendingReviewsFailed={false}
      />,
    );

    expect(screen.getByRole("heading", { name: "Pending Reviews" })).toBeInTheDocument();
    const reviewLink = screen.getByRole("link", { name: "Review Submission" });
    expect(reviewLink).toHaveAttribute("href", "/submissions/submission-1");
    expect(screen.getByRole("link", { name: "Review cold chain report" })).toHaveAttribute(
      "href",
      "/submissions/submission-1",
    );
    expect(within(document.body).getByText(/Member One · Team One/)).toBeInTheDocument();
  });
});
