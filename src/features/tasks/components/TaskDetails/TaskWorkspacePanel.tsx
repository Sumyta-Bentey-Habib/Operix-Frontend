"use client";

import { TaskSubmissions } from "@/features/submissions";
import { TASK_DETAILS_STRINGS } from "@/utils/task-strings";
import type { Task } from "../../types/task.types";
import { TaskAttachments } from "../TaskAttachments";
import { TaskHistory } from "../TaskHistory";
import { TaskDetailGlyph, type TaskDetailGlyphKind } from "./task-detail-glyphs";
import { TaskDetailPanel } from "./TaskDetailPanel";
import { taskDetailPanel } from "./task-detail-surface";
import type { TaskDetailTabKey } from "./task-detail-view";

const TABS: Array<{ key: TaskDetailTabKey; label: string; glyph: TaskDetailGlyphKind }> = [
  { key: "submissions", label: TASK_DETAILS_STRINGS.tabs.submissions, glyph: "upload" },
  { key: "attachments", label: TASK_DETAILS_STRINGS.tabs.attachments, glyph: "paperclip" },
  { key: "history", label: TASK_DETAILS_STRINGS.tabs.history, glyph: "history" },
];

export interface TaskWorkspacePanelProps {
  task: Task;
  activeTab: TaskDetailTabKey;
  onSelectTab: (tab: TaskDetailTabKey) => void;
  isTeamOpenClaimVisitor: boolean;
  historyRefreshKey: number;
  onWorkflowRefresh: () => Promise<void>;
  onTaskRefresh: () => Promise<void>;
}

/**
 * The left-hand workspace: Submissions, Attachments and Activity History tabs.
 * The open-claim discovery read keeps its reduced panel because the backend
 * deliberately withholds those artifacts from that visitor.
 */
export const TaskWorkspacePanel = ({
  task,
  activeTab,
  onSelectTab,
  isTeamOpenClaimVisitor,
  historyRefreshKey,
  onWorkflowRefresh,
  onTaskRefresh,
}: TaskWorkspacePanelProps) => {
  if (isTeamOpenClaimVisitor) {
    return (
      <TaskDetailPanel
        glyph="info"
        title={TASK_DETAILS_STRINGS.sections.openClaim}
        className="@min-[64rem]:flex-1"
        bodyClassName="px-4 pt-3 pb-4"
      >
        <p className="m-0 max-w-[62ch] text-[12.5px] leading-relaxed text-ink-secondary">
          {TASK_DETAILS_STRINGS.sections.openClaimDescription}
        </p>
      </TaskDetailPanel>
    );
  }

  return (
    <section
      className={`${taskDetailPanel} flex min-h-0 min-w-0 flex-col @min-[64rem]:flex-1`}
      data-task-panel="Task Workspace"
    >
      <div
        role="tablist"
        aria-label={TASK_DETAILS_STRINGS.sections.workspace}
        className="flex items-center gap-1.5 overflow-x-auto border-b border-line-subtle px-3 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              id={`task-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`task-tabpanel-${tab.key}`}
              onClick={() => onSelectTab(tab.key)}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] border px-3 text-[12px] leading-none font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
                selected
                  ? "border-brand/40 bg-brand-soft text-brand"
                  : "border-transparent text-ink-secondary hover:bg-hover hover:text-ink"
              }`}
            >
              <TaskDetailGlyph kind={tab.glyph} size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div
        id={`task-tabpanel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`task-tab-${activeTab}`}
        className="flex min-h-0 min-w-0 flex-1 flex-col p-3.5"
      >
        {activeTab === "submissions" && (
          <TaskSubmissions task={task} onWorkflowRefresh={onWorkflowRefresh} />
        )}
        {activeTab === "attachments" && (
          <TaskAttachments task={task} onTaskRefresh={onTaskRefresh} />
        )}
        {activeTab === "history" && <TaskHistory taskId={task.id} refreshKey={historyRefreshKey} />}
      </div>
    </section>
  );
};
