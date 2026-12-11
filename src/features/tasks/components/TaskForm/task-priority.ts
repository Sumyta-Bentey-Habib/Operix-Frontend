import type { TaskPriority } from "../../types/task.types";

/**
 * Priority dot colours.
 *
 * The mapping already existed in the TaskForm stylesheet (Low = muted,
 * Medium = info, High = warning, Urgent = destructive); it is repeated here as
 * utilities so the new layout carries no stylesheet.
 */
export const priorityDotClass: Record<TaskPriority, string> = {
  LOW: "bg-(--text-muted)",
  MEDIUM: "bg-(--info)",
  HIGH: "bg-(--warning)",
  URGENT: "bg-(--destructive)",
};
