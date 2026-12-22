"use client";

import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { useOptionalAuth } from "@/context/AuthContext";
import type { OperixViewer } from "@/types/auth";
import {
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  ContactsIcon,
  HistoryIcon,
  LockIcon,
  PlusIcon,
  SettingsIcon,
  SparklesIcon,
  TodoIcon,
} from "@/components/icons";
import type { Team } from "@/features/teams";
import {
  canCreateEveryoneBatch,
  canCreateGlobalTask,
  canCreateTeamEveryoneBatch,
} from "@/lib/auth/permissions";
import { formatDateTimeDisplay } from "@/utils/calendar";
import { TASK_CREATE_STRINGS } from "@/utils/task-strings";
import { taskApi } from "../../api/task.api";
import { useBulkRecipientPreview } from "../../hooks/use-bulk-recipient-preview";
import type {
  BulkRecipientOption,
  CreateTaskDistributionInput,
  CreateBulkTaskInput,
  CreateTaskInput,
  TaskAssignmentStrategy,
  TaskBatchRecipientMode,
  TaskCompletionMode,
  TaskPriority,
  TaskRecurrenceFrequency,
  TaskScope,
} from "../../types/task.types";
import { getBulkRecipientGuidance } from "../../utils/bulk-recipient-guidance";
import { buildAssignmentPayload } from "../../utils/task-assignment-strategy";
import {
  AI_DRAFT_PROMPT_MAX_LENGTH,
  isAiDraftPromptReady,
  toAiDraftFieldValues,
} from "../../utils/task-ai-draft";
import { getTaskAiDraftErrorMessage } from "../task-errors";
import { TaskTeamPicker } from "../TaskTeamPicker";
import { TaskAssigneePicker } from "../TaskAssigneePicker";
import { BulkRecipientPicker } from "./BulkRecipientPicker";
import { EveryoneRecipientsPreview } from "./EveryoneRecipientsPreview";
import type { Member } from "@/features/members/types/member.types";
import { DateTimePicker } from "@/components/ui/DateTimePicker";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { TaskFormCard } from "./TaskFormCard";
import { TaskAsidePanel, TaskFormSegmented } from "./TaskFormSegmented";
import { TaskSummaryPanel } from "./TaskSummaryPanel";
import { TaskTipsPanel } from "./TaskTipsPanel";
import { TaskToggle } from "./TaskToggle";
import { priorityDotClass } from "./task-priority";
import {
  taskCallout,
  taskCounter,
  taskField,
  taskFixedValue,
  taskHelper,
  taskInput,
  taskLabel,
  taskLabelNote,
  taskRequired,
  taskTextarea,
} from "./task-form-surface";

type DistributionMode = "IMMEDIATE" | "SCHEDULED" | "LEAD_TIME";
type RecurrenceSelection = "NONE" | TaskRecurrenceFrequency;

/** Fields AI is allowed to populate, captured for one-level undo. */
interface AiFillSnapshot {
  title: string;
  description: string;
  priority: TaskPriority;
  dueAt: string;
  completionMode: TaskCompletionMode;
}

const DISTRIBUTION_MODES: { value: DistributionMode; label: string }[] = [
  { value: "IMMEDIATE", label: TASK_CREATE_STRINGS.distribution.modeImmediate },
  { value: "SCHEDULED", label: TASK_CREATE_STRINGS.distribution.modeScheduled },
  { value: "LEAD_TIME", label: TASK_CREATE_STRINGS.distribution.modeLeadTime },
];

const RECURRENCE_OPTIONS: { value: RecurrenceSelection; label: string }[] = [
  { value: "NONE", label: TASK_CREATE_STRINGS.recurrence.modeNone },
  { value: "WEEKLY", label: TASK_CREATE_STRINGS.recurrence.modeWeekly },
  { value: "MONTHLY", label: TASK_CREATE_STRINGS.recurrence.modeMonthly },
];

const DISTRIBUTION_LEAD_TIME_OPTIONS = Object.entries(TASK_CREATE_STRINGS.distribution.presets).map(
  ([value, label]) => ({ value: Number(value), label }),
);

const REMINDER_LEAD_TIME_OPTIONS = Object.entries(TASK_CREATE_STRINGS.reminder.presets).map(
  ([value, label]) => ({ value: Number(value), label }),
);

const RECIPIENT_MODE_OPTIONS: { value: TaskBatchRecipientMode; label: string }[] = [
  { value: "EVERYONE", label: "Everyone" },
  { value: "TEAM_MEMBERS_ONLY", label: "Team Members Only" },
  { value: "TEAM_ADMINS_ONLY", label: "Team Admins Only" },
  { value: "SELECTED_INDIVIDUALS", label: "Selected Individuals" },
];

const RECIPIENT_MODE_LABELS: Record<TaskBatchRecipientMode, string> = {
  EVERYONE: "Everyone",
  TEAM_MEMBERS_ONLY: "Team Members Only",
  TEAM_ADMINS_ONLY: "Team Admins Only",
  SELECTED_INDIVIDUALS: "Selected Individuals",
};

const recipientModeHelper = (
  mode: TaskBatchRecipientMode,
  scope: TaskScope,
  viewerRole: OperixViewer["role"] | undefined,
): string => {
  if (mode === "TEAM_MEMBERS_ONLY") {
    return scope === "TEAM"
      ? "Active Members of the selected Team receive Tasks; Admins are excluded."
      : "All active Team Members across Teams receive Tasks; Admins and teamless Members are excluded.";
  }
  if (mode === "TEAM_ADMINS_ONLY") {
    return scope === "TEAM"
      ? "The active Admin who administers the selected Team receives the Task; ordinary Members are excluded."
      : "Active Admins who administer at least one Team receive Tasks; ordinary Members are excluded.";
  }
  if (mode === "SELECTED_INDIVIDUALS") {
    return scope === "TEAM"
      ? "Choose one or more active Members or the Team Admin from the selected Team."
      : "Choose one or more active Admins or Members across Teams.";
  }
  return scope === "TEAM"
    ? "The active Team Admin and active Team Members receive Tasks."
    : viewerRole === "SUPER_ADMIN"
      ? "All active Admins and Members receive Tasks; Super Admins are excluded."
      : "All active Admins and Members receive Tasks; Super Admins are excluded.";
};

export interface TaskFormProps {
  pending: boolean;
  error: string | null;
  onSubmit: (input: CreateTaskInput) => void;
  onBulkSubmit?: (input: CreateBulkTaskInput) => void;
  onCancel?: () => void;
  viewer?: OperixViewer | null;
  /**
   * Page title block (icon, heading, subtitle) rendered on the same line as the
   * form actions. The page keeps ownership of the heading markup; the form keeps
   * the actions beside it, so there is exactly one set of submit controls.
   */
  header?: ReactNode;
}

const PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const PRIORITY_SELECT_OPTIONS = PRIORITIES.map((level) => ({
  value: level,
  label: TASK_CREATE_STRINGS.priorities[level].label,
}));
const RECURRENCE_SELECT_OPTIONS = RECURRENCE_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
}));
const REMINDER_LEAD_SELECT_OPTIONS = REMINDER_LEAD_TIME_OPTIONS.map((option) => ({
  value: String(option.value),
  label: option.label,
}));
const DISTRIBUTION_LEAD_SELECT_OPTIONS = DISTRIBUTION_LEAD_TIME_OPTIONS.map((option) => ({
  value: String(option.value),
  label: option.label,
}));
const taskSelectTrigger = "h-9 w-full rounded-[9px] pl-3 pr-1.5 text-[12.5px] font-medium text-ink";

const toIsoOrUndefined = (value: string) => (value ? new Date(value).toISOString() : undefined);

export const TaskForm = ({
  pending,
  error,
  onSubmit,
  onBulkSubmit,
  onCancel,
  viewer: propViewer,
  header,
}: TaskFormProps) => {
  const optionalAuth = useOptionalAuth();
  const viewer = propViewer !== undefined ? propViewer : (optionalAuth?.viewer ?? null);
  const canMakeGlobal = canCreateGlobalTask(viewer);
  const canUseEveryone = canCreateEveryoneBatch(viewer);
  // Mirrors the backend Task AI role gate: only Super Admin and Admin may draft.
  const canUseAiDraft = viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";
  const [assignmentMode, setAssignmentMode] = useState<"STANDARD" | "EVERYONE">("STANDARD");
  const [recipientMode, setRecipientMode] = useState<TaskBatchRecipientMode>("EVERYONE");
  const [selectedRecipients, setSelectedRecipients] = useState<BulkRecipientOption[]>([]);
  const [scope, setScope] = useState<TaskScope>("TEAM");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [remarks, setRemarks] = useState("");
  /** Remarks are optional, so the field starts collapsed and auto-opens with a value. */
  const [remarksOpen, setRemarksOpen] = useState(false);
  const remarksRef = useRef<HTMLTextAreaElement>(null);
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueAt, setDueAt] = useState("");
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [notifyAll, setNotifyAll] = useState(false);
  const [distributionMode, setDistributionMode] = useState<DistributionMode>("IMMEDIATE");
  const [distributionScheduledAt, setDistributionScheduledAt] = useState("");
  const [distributionLeadMinutes, setDistributionLeadMinutes] = useState(1440);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderLeadMinutes, setReminderLeadMinutes] = useState(1440);
  const [assignmentStrategy, setAssignmentStrategy] =
    useState<TaskAssignmentStrategy>("OPEN_CLAIM");
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<RecurrenceSelection>("NONE");
  const [responsibleMember, setResponsibleMember] = useState<Member | null>(null);
  const [completionMode, setCompletionMode] = useState<TaskCompletionMode>("REVIEW_REQUIRED");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiPending, setAiPending] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiFilled, setAiFilled] = useState(false);
  const [aiSnapshot, setAiSnapshot] = useState<AiFillSnapshot | null>(null);
  const aiRequestIdRef = useRef(0);
  const aiAbortRef = useRef<AbortController | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const bulkPreview = useBulkRecipientPreview({
    enabled:
      assignmentMode === "EVERYONE" &&
      canUseEveryone &&
      (viewer?.role === "SUPER_ADMIN" || scope === "TEAM") &&
      (recipientMode !== "SELECTED_INDIVIDUALS" || selectedRecipients.length > 0),
    scope: scope === "GLOBAL" ? "GLOBAL" : "TEAM",
    teamId: selectedTeam?.id ?? null,
    recipientMode,
    selectedRecipientIds: selectedRecipients.map((recipient) => recipient.id),
  });
  const bulkRecipientsBlocked =
    assignmentMode === "EVERYONE" &&
    bulkPreview.status === "ready" &&
    bulkPreview.data?.eligibility.status === "BLOCKED";

  const hasDueDate = Boolean(dueAt);
  const isEveryone = assignmentMode === "EVERYONE";
  const adminEveryoneRecurrenceBlocked = assignmentMode === "EVERYONE" && viewer?.role === "ADMIN";
  const globalOpenSelfClaim =
    scope === "GLOBAL" && assignmentStrategy === "OPEN_CLAIM" && recurrenceFrequency === "NONE";
  const isCompletionModeSelectable = scope === "TEAM" && recurrenceFrequency === "NONE";
  const aiPromptReady = isAiDraftPromptReady(aiPrompt);
  const showAssigneePicker = assignmentStrategy === "DIRECT_ASSIGN";
  /**
   * Only recurring (Weekly/Monthly) Tasks support deadline reminders. The
   * switch stays enabled for recurring Tasks so the user can choose on/off;
   * a recurring Task still requires a due date before submit.
   */
  const showReminderToggle = recurrenceFrequency !== "NONE";

  useEffect(
    () => () => {
      aiAbortRef.current?.abort();
    },
    [],
  );

  // Opening the optional Remarks field moves focus into it, so a keyboard user
  // is not dropped back on <body> when the disclosure button unmounts.
  useEffect(() => {
    if (remarksOpen) remarksRef.current?.focus();
  }, [remarksOpen]);

  /**
   * A Team switch invalidates the chosen assignee.
   *
   * The Member payload carries no Team membership, so compatibility cannot be
   * re-checked locally; the safe behavior is to require a fresh pick from the
   * new Team's list. The backend revalidates eligibility on submit regardless.
   */
  const handleSelectTeam = (team: Team) => {
    if (responsibleMember && team.id !== selectedTeam?.id) {
      setResponsibleMember(null);
    }
    if (team.id !== selectedTeam?.id) {
      setSelectedRecipients([]);
    }
    setSelectedTeam(team);
  };

  const handleClearTeam = () => {
    if (responsibleMember) {
      setResponsibleMember(null);
    }
    setSelectedRecipients([]);
    setSelectedTeam(null);
  };

  const handleScopeChange = (next: TaskScope) => {
    if (next !== scope) {
      setSelectedRecipients([]);
    }
    setScope(next);
    if (localError) setLocalError(null);
  };

  const handleRecipientModeChange = (nextValue: string) => {
    const next = nextValue as TaskBatchRecipientMode;
    setRecipientMode(next);
    if (next !== "SELECTED_INDIVIDUALS") {
      setSelectedRecipients([]);
    }
    if (localError) setLocalError(null);
  };

  /**
   * Picking a person means the Task is assigned now, so the strategy follows the
   * choice instead of leaving a contradictory payload possible.
   */
  const handleSelectResponsibleMember = (member: Member) => {
    setResponsibleMember(member);
    setAssignmentStrategy("DIRECT_ASSIGN");
    if (localError) setLocalError(null);
  };

  const handleSelectStrategy = (strategy: TaskAssignmentStrategy) => {
    setAssignmentStrategy(strategy);
    if (strategy === "OPEN_CLAIM") {
      setResponsibleMember(null);
    }
    if (localError) setLocalError(null);
  };

  const generateAndFill = async () => {
    if (!aiPromptReady) {
      setAiError(TASK_CREATE_STRINGS.ai.promptTooShort);
      return;
    }

    const requestId = aiRequestIdRef.current + 1;
    aiRequestIdRef.current = requestId;
    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;

    setAiPending(true);
    setAiError(null);

    try {
      const draft = await taskApi.generateAiDraft(
        { prompt: aiPrompt.trim() },
        { signal: controller.signal },
      );

      if (requestId !== aiRequestIdRef.current) return;

      const values = toAiDraftFieldValues(draft);

      // One-level undo: always snapshot the state immediately before this fill.
      setAiSnapshot({ title, description, priority, dueAt, completionMode });

      setTitle(values.title);
      setDescription(values.description);
      setPriority(values.priority);
      // A null suggestion must never wipe a deadline the human already chose.
      if (values.dueAt) setDueAt(values.dueAt);
      // Global and recurring tasks are governed by deterministic rules.
      if (isCompletionModeSelectable) setCompletionMode(values.completionMode);

      setAiFilled(true);
      setLocalError(null);
    } catch (draftError) {
      if (requestId !== aiRequestIdRef.current || controller.signal.aborted) return;
      // A failed fill must never clear or revert what the human already typed.
      setAiError(getTaskAiDraftErrorMessage(draftError));
    } finally {
      if (requestId === aiRequestIdRef.current) setAiPending(false);
    }
  };

  const undoAiFill = () => {
    if (!aiSnapshot) return;

    setTitle(aiSnapshot.title);
    setDescription(aiSnapshot.description);
    setPriority(aiSnapshot.priority);
    setDueAt(aiSnapshot.dueAt);
    setCompletionMode(aiSnapshot.completionMode);
    setAiSnapshot(null);
    setAiFilled(false);
    setAiError(null);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setLocalError(TASK_CREATE_STRINGS.validation.titleRequired);
      // Move the user to the field that failed instead of leaving them at the
      // action bar with no visible reason.
      requestAnimationFrame(() => {
        document.getElementById("task-title")?.focus();
      });
      return;
    }

    if (assignmentMode === "EVERYONE") {
      if (!dueAt) {
        setLocalError("A due date is required when assigning to everyone.");
        return;
      }
      if (scope === "TEAM" && !selectedTeam) {
        setLocalError(TASK_CREATE_STRINGS.validation.teamRequired);
        return;
      }
      if (viewer?.role === "ADMIN") {
        if (scope === "GLOBAL") {
          setLocalError(TASK_CREATE_STRINGS.validation.globalEveryoneNotAllowed);
          return;
        }
        if (recurrenceFrequency !== "NONE") {
          setLocalError(TASK_CREATE_STRINGS.validation.recurrenceAdminEveryone);
          return;
        }
        if (!canCreateTeamEveryoneBatch(viewer, selectedTeam?.id)) {
          setLocalError(TASK_CREATE_STRINGS.validation.teamNotAdministered);
          return;
        }
      }
      if (recipientMode === "SELECTED_INDIVIDUALS" && selectedRecipients.length === 0) {
        setLocalError(TASK_CREATE_STRINGS.validation.selectedRecipientsRequired);
        return;
      }
      if (bulkRecipientsBlocked) {
        const eligibility = bulkPreview.data?.eligibility;
        setLocalError(
          eligibility
            ? getBulkRecipientGuidance({
                reason: eligibility.reason ?? "unknown",
                counts: eligibility.counts,
              }).message
            : TASK_CREATE_STRINGS.validation.recipientsBlocked,
        );
        return;
      }
      setLocalError(null);
      onBulkSubmit?.({
        title: trimmedTitle,
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
        priority,
        dueAt: new Date(dueAt).toISOString(),
        scope: scope === "GLOBAL" ? "GLOBAL" : "TEAM",
        recipientMode,
        ...(recipientMode === "SELECTED_INDIVIDUALS"
          ? { recipientUserIds: selectedRecipients.map((recipient) => recipient.id) }
          : {}),
        ...(scope === "TEAM" && selectedTeam ? { teamId: selectedTeam.id } : {}),
        ...(recurrenceFrequency !== "NONE"
          ? {
              recurrence: {
                frequency: recurrenceFrequency,
                reminderLeadMinutes: reminderEnabled ? reminderLeadMinutes : null,
              },
            }
          : {}),
      });
      return;
    }

    if (scope === "TEAM" && !selectedTeam) {
      setLocalError(TASK_CREATE_STRINGS.validation.teamRequired);
      requestAnimationFrame(() => {
        const marker = document.getElementById("task-team-error");
        if (marker && typeof marker.scrollIntoView === "function") {
          marker.scrollIntoView({ block: "center" });
        }
      });
      return;
    }

    if (recurrenceFrequency !== "NONE" && !hasDueDate) {
      setLocalError(TASK_CREATE_STRINGS.validation.recurrenceDueDateRequired);
      return;
    }

    if (recurrenceFrequency !== "NONE" && !responsibleMember) {
      setLocalError(TASK_CREATE_STRINGS.validation.responsibleMemberRequired);
      return;
    }

    const assignment = buildAssignmentPayload({
      strategy: assignmentStrategy,
      responsibleUserId: responsibleMember?.id ?? null,
      recurring: recurrenceFrequency !== "NONE",
    });
    if (!assignment.ok) {
      setLocalError(
        assignment.issue === "ASSIGNEE_REQUIRED"
          ? TASK_CREATE_STRINGS.assignmentStrategy.chooseAssignee
          : TASK_CREATE_STRINGS.assignmentStrategy.recurringRequiresDirect,
      );
      return;
    }

    setLocalError(null);
    const trimmedDescription = description.trim();
    const trimmedRemarks = remarks.trim();

    // Explicitly persist off as null so the recurrence never falls back to the
    // legacy default lead time when reminders are disabled.
    const recurrence =
      recurrenceFrequency !== "NONE"
        ? {
            frequency: recurrenceFrequency,
            reminderLeadMinutes: reminderEnabled ? reminderLeadMinutes : null,
          }
        : undefined;

    // Global and recurring tasks always complete directly; the backend rejects
    // REVIEW_REQUIRED for both, so the selector only governs one-time Team tasks.
    const resolvedCompletionMode: TaskCompletionMode = isCompletionModeSelectable
      ? completionMode
      : "DIRECT";

    if (scope === "GLOBAL") {
      // Build distribution input with scheduling.
      // For recurring tasks the backend ONLY accepts leadMinutes (no scheduledAt, no bare notifyAll).
      let distribution: CreateTaskDistributionInput | undefined;
      if (notifyAll) {
        if (recurrenceFrequency !== "NONE" && hasDueDate) {
          // Recurring: always force lead-time distribution
          distribution = { notifyAll: true, leadMinutes: distributionLeadMinutes };
        } else if (recurrenceFrequency === "NONE") {
          distribution = { notifyAll: true };
          if (distributionMode === "SCHEDULED" && distributionScheduledAt) {
            distribution.scheduledAt = new Date(distributionScheduledAt).toISOString();
          } else if (distributionMode === "LEAD_TIME" && hasDueDate) {
            distribution.leadMinutes = distributionLeadMinutes;
          }
        }
      }

      onSubmit({
        title: trimmedTitle,
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        ...(trimmedRemarks ? { remarks: trimmedRemarks } : {}),
        priority,
        ...(toIsoOrUndefined(dueAt) ? { dueAt: toIsoOrUndefined(dueAt) } : {}),
        scope: "GLOBAL",
        completionMode: resolvedCompletionMode,
        assignmentStrategy: assignment.payload.assignmentStrategy,
        allowSelfClaim: globalOpenSelfClaim,
        ...(assignment.payload.responsibleUserId
          ? { responsibleUserId: assignment.payload.responsibleUserId }
          : {}),
        ...(recurrence ? { recurrence } : {}),
        ...(distribution ? { distribution } : {}),
      });
    } else {
      onSubmit({
        title: trimmedTitle,
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        ...(trimmedRemarks ? { remarks: trimmedRemarks } : {}),
        priority,
        ...(toIsoOrUndefined(dueAt) ? { dueAt: toIsoOrUndefined(dueAt) } : {}),
        scope: "TEAM",
        teamId: selectedTeam!.id,
        completionMode: resolvedCompletionMode,
        assignmentStrategy: assignment.payload.assignmentStrategy,
        allowSelfClaim: assignment.payload.allowSelfClaim,
        ...(assignment.payload.responsibleUserId
          ? { responsibleUserId: assignment.payload.responsibleUserId }
          : {}),
        ...(recurrence ? { recurrence } : {}),
      });
    }
  };

  const titleInvalid = localError === TASK_CREATE_STRINGS.validation.titleRequired;
  const teamInvalid = localError === TASK_CREATE_STRINGS.validation.teamRequired;
  // The specific message is rendered inline next to the field; the action bar
  // carries a short summary so the copy is not repeated verbatim.
  const activeError =
    titleInvalid || teamInvalid
      ? TASK_CREATE_STRINGS.validation.fixHighlighted
      : (localError ?? error);
  const recurrenceLabel =
    RECURRENCE_OPTIONS.find((option) => option.value === recurrenceFrequency)?.label ??
    TASK_CREATE_STRINGS.recurrence.modeNone;

  const summaryAssignee = isEveryone
    ? RECIPIENT_MODE_LABELS[recipientMode]
    : responsibleMember
      ? responsibleMember.name
      : null;
  const summaryAssigneeHint = isEveryone
    ? "Each eligible recipient receives an independent review Task."
    : !responsibleMember && assignmentStrategy === "OPEN_CLAIM"
      ? "Open claim: the first eligible member can take this Task."
      : null;

  /** Assignment-mode selector; only roles allowed to batch see it. */
  const assignmentModeField = canUseEveryone ? (
    <div className={taskField}>
      <span className={taskLabel}>Assignment Mode</span>
      <TaskFormSegmented
        label="Assignment Mode"
        value={assignmentMode}
        onChange={(next) => {
          setAssignmentMode(next);
          if (next !== "EVERYONE") {
            setSelectedRecipients([]);
            setRecipientMode("EVERYONE");
          }
          // Admin recurring bulk is one-time only; a previously chosen schedule
          // must not survive into an unsupported payload.
          if (next === "EVERYONE" && viewer?.role === "ADMIN") {
            setRecurrenceFrequency("NONE");
          }
        }}
        options={[
          { value: "STANDARD", label: "Standard" },
          { value: "EVERYONE", label: "Everyone" },
        ]}
      />
      <p className={taskHelper}>
        {isEveryone
          ? viewer?.role === "ADMIN"
            ? TASK_CREATE_STRINGS.assignmentMode.teamAdminEveryoneHelper
            : TASK_CREATE_STRINGS.assignmentMode.everyoneHelper
          : TASK_CREATE_STRINGS.assignmentMode.standardHelper}
      </p>
    </div>
  ) : null;

  /** Task scope selector; the Global option is Super Admin only. */
  const scopeField = canMakeGlobal ? (
    <div className={taskField}>
      <span className={taskLabel}>{TASK_CREATE_STRINGS.fields.scopeLabel}</span>
      <TaskFormSegmented
        label={TASK_CREATE_STRINGS.fields.scopeLabel}
        value={scope}
        onChange={(next) => handleScopeChange(next)}
        options={[
          { value: "TEAM", label: TASK_CREATE_STRINGS.fields.scopeTeam },
          { value: "GLOBAL", label: TASK_CREATE_STRINGS.fields.scopeGlobal },
        ]}
      />
      <p className={taskHelper}>
        {scope === "TEAM"
          ? TASK_CREATE_STRINGS.fields.scopeTeamDescription
          : TASK_CREATE_STRINGS.fields.scopeGlobalDescription}
      </p>
    </div>
  ) : (
    <div className={taskField}>
      <span className={taskLabel}>{TASK_CREATE_STRINGS.fields.scopeLabel}</span>
      <p className={taskFixedValue}>
        <LockIcon size={12} aria-hidden="true" />
        {TASK_CREATE_STRINGS.fields.scopeTeam}
      </p>
      <p className={taskHelper}>{TASK_CREATE_STRINGS.fields.scopeTeamDescription}</p>
    </div>
  );

  const strategyField = (
    <div className={taskField}>
      <span className={taskLabel}>{TASK_CREATE_STRINGS.assignmentStrategy.sectionLabel}</span>
      <TaskFormSegmented
        label={TASK_CREATE_STRINGS.assignmentStrategy.sectionLabel}
        value={assignmentStrategy}
        onChange={handleSelectStrategy}
        options={[
          { value: "DIRECT_ASSIGN", label: TASK_CREATE_STRINGS.assignmentStrategy.directAssign },
          {
            value: "OPEN_CLAIM",
            label: TASK_CREATE_STRINGS.assignmentStrategy.openClaim,
            disabled: recurrenceFrequency !== "NONE",
          },
        ]}
      />
      <p className={taskHelper}>
        {recurrenceFrequency !== "NONE"
          ? TASK_CREATE_STRINGS.assignmentStrategy.recurringRequiresDirect
          : assignmentStrategy === "DIRECT_ASSIGN"
            ? TASK_CREATE_STRINGS.assignmentStrategy.directHelper
            : TASK_CREATE_STRINGS.assignmentStrategy.openHelper}
      </p>
      {scope === "GLOBAL" && (
        <p className={taskHelper}>
          {globalOpenSelfClaim
            ? TASK_CREATE_STRINGS.selfClaim.globalOpen
            : recurrenceFrequency !== "NONE"
              ? TASK_CREATE_STRINGS.selfClaim.globalRecurring
              : TASK_CREATE_STRINGS.selfClaim.globalAssigned}
        </p>
      )}
    </div>
  );
  const completionModeField = isCompletionModeSelectable ? (
    <div className={taskField}>
      <span className={taskLabel}>{TASK_CREATE_STRINGS.completionMode.sectionLabel}</span>
      <TaskFormSegmented
        label={TASK_CREATE_STRINGS.completionMode.sectionLabel}
        value={completionMode}
        onChange={setCompletionMode}
        options={[
          {
            value: "REVIEW_REQUIRED",
            label: TASK_CREATE_STRINGS.completionMode.reviewRequired,
          },
          { value: "DIRECT", label: TASK_CREATE_STRINGS.completionMode.direct },
        ]}
      />
      <p className={taskHelper}>
        {completionMode === "REVIEW_REQUIRED"
          ? TASK_CREATE_STRINGS.completionMode.reviewRequiredDescription
          : TASK_CREATE_STRINGS.completionMode.directDescription}
      </p>
    </div>
  ) : null;

  const teamField = (
    <div className={taskField}>
      <span className={taskLabel}>
        {TASK_CREATE_STRINGS.fields.teamLabel}
        <span className={taskRequired}>{TASK_CREATE_STRINGS.fields.teamRequired}</span>
      </span>
      <div
        className={`min-w-0 rounded-[9px] ${teamInvalid ? "ring-1 ring-critical/60" : ""}`}
        aria-invalid={teamInvalid || undefined}
      >
        <TaskTeamPicker
          selectedTeamId={selectedTeam?.id ?? ""}
          selectedTeam={selectedTeam}
          variant="compact"
          label={TASK_CREATE_STRINGS.fields.teamLabel}
          placeholder={TASK_CREATE_STRINGS.fields.teamPlaceholder}
          onSelect={(team) => {
            handleSelectTeam(team);
            if (localError) setLocalError(null);
          }}
          onClear={handleClearTeam}
        />
      </div>
      {teamInvalid && (
        <p id="task-team-error" className="text-[10.5px] font-medium text-critical">
          {TASK_CREATE_STRINGS.validation.teamRequired}
        </p>
      )}
      <p className={taskHelper}>{TASK_CREATE_STRINGS.fields.teamHelper}</p>
    </div>
  );

  /** Global Tasks carry no Team; the column states the fact instead of hiding. */
  const globalScopeField = (
    <div className={taskField}>
      <span className={taskLabel}>{TASK_CREATE_STRINGS.fields.teamLabel}</span>
      <p className={taskFixedValue}>
        <LockIcon size={12} aria-hidden="true" />
        {TASK_CREATE_STRINGS.summary.globalScope}
      </p>
      <p className={taskHelper}>{TASK_CREATE_STRINGS.fields.teamNotRequiredForGlobal}</p>
    </div>
  );

  const assigneeField = (
    <div className={taskField} id="task-assignee">
      <span className={taskLabel}>
        {TASK_CREATE_STRINGS.summary.assignee}
        {showAssigneePicker && <span className={taskRequired}>*</span>}
      </span>

      {responsibleMember ? (
        <div className="flex h-9 items-center justify-between gap-2 rounded-[9px] border border-brand/30 bg-brand-soft px-3">
          <span className="min-w-0 truncate text-[12.5px] font-semibold text-ink">
            {responsibleMember.name}
          </span>
          <button
            type="button"
            className="shrink-0 text-[10.5px] font-semibold text-ink-secondary underline-offset-2 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            onClick={() => setResponsibleMember(null)}
          >
            {TASK_CREATE_STRINGS.recurrence.responsibleMemberClear}
          </button>
        </div>
      ) : showAssigneePicker ? (
        <TaskAssigneePicker
          selectedMemberId=""
          selectedMember={null}
          teamId={scope === "TEAM" ? (selectedTeam?.id ?? null) : null}
          requireActive
          variant="compact"
          label={TASK_CREATE_STRINGS.summary.assignee}
          placeholder={TASK_CREATE_STRINGS.fields.assigneePlaceholder}
          onSelect={handleSelectResponsibleMember}
        />
      ) : (
        <p className={taskFixedValue}>
          <span className="truncate">
            {TASK_CREATE_STRINGS.assignmentStrategy.openClaimNoAssignee}
          </span>
        </p>
      )}

      {showAssigneePicker ? (
        <p className={taskHelper}>
          {scope === "TEAM"
            ? recurrenceFrequency !== "NONE"
              ? TASK_CREATE_STRINGS.recurrence.responsibleMemberHelper
              : TASK_CREATE_STRINGS.recurrence.responsibleMemberImmediate
            : TASK_CREATE_STRINGS.selfClaim.globalResponsibleHelper}
        </p>
      ) : (
        <p className={taskHelper}>{TASK_CREATE_STRINGS.assignmentStrategy.openClaimHint}</p>
      )}
    </div>
  );

  return (
    <form className="flex w-full min-w-0 flex-col gap-3 xl:grow" onSubmit={submit} noValidate>
      {/* Header row: the page title block and the form actions share one line, so
          Cancel / Create Task sit at the top-right like the approved reference
          and never need a second, duplicated action bar lower down. */}
      <div
        data-task-header=""
        className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
      >
        {header}
        <div
          data-task-actions=""
          className="flex shrink-0 flex-wrap items-center justify-end gap-2"
        >
          {onCancel && (
            <button
              type="button"
              className="inline-flex h-9 items-center rounded-[10px] border border-line bg-field px-4 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
              onClick={onCancel}
              disabled={pending}
            >
              {TASK_CREATE_STRINGS.actions.cancel}
            </button>
          )}
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-brand bg-brand px-4 text-[13px] font-bold text-ink-onbrand transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
            disabled={pending || bulkRecipientsBlocked}
            aria-describedby={bulkRecipientsBlocked ? "bulk-recipient-preview" : undefined}
          >
            {pending ? (
              <>
                <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                <span>{TASK_CREATE_STRINGS.actions.submitting}</span>
              </>
            ) : (
              <>
                <CheckCircleIcon size={15} />
                <span>{TASK_CREATE_STRINGS.actions.submit}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {activeError && (
        <div
          role="alert"
          data-task-error=""
          className="flex items-start gap-2 rounded-[10px] border border-critical/40 bg-critical/10 px-3 py-2 text-[12px] leading-snug text-ink"
        >
          <span
            aria-hidden="true"
            className="mt-px grid size-4 shrink-0 place-items-center rounded-full bg-critical text-[10px] font-bold text-ink-onbrand"
          >
            !
          </span>
          <p className="min-w-0">{activeError}</p>
        </div>
      )}

      <div
        data-task-grid=""
        className="grid min-w-0 grid-cols-1 items-stretch gap-1.5 xl:grow xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] xl:gap-x-6"
      >
        {/* Left column - the create workflow in reference order */}
        <div data-task-column="primary" className="flex min-w-0 flex-col gap-1.5">
          <TaskFormCard
            id="details"
            step={1}
            title={TASK_CREATE_STRINGS.sections.taskDetails}
            note={TASK_CREATE_STRINGS.sections.taskDetailsSubtitle}
            icon={<TodoIcon size={16} />}
            className="xl:grow"
          >
            <div className={taskField}>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="task-title" className={taskLabel}>
                  {TASK_CREATE_STRINGS.fields.titleLabel}
                  <span className={taskRequired}>{TASK_CREATE_STRINGS.fields.titleRequired}</span>
                </label>
                <span className={taskCounter}>{title.length} / 180</span>
              </div>
              <input
                id="task-title"
                className={`${taskInput} ${
                  titleInvalid ? "border-critical focus:border-critical focus:ring-critical/20" : ""
                }`}
                value={title}
                maxLength={180}
                aria-invalid={titleInvalid || undefined}
                aria-describedby={titleInvalid ? "task-title-error" : undefined}
                onChange={(event) => {
                  setTitle(event.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder={TASK_CREATE_STRINGS.fields.titlePlaceholder}
                required
              />
              {titleInvalid && (
                <p id="task-title-error" className="text-[11px] font-medium text-critical">
                  {TASK_CREATE_STRINGS.validation.titleRequired}
                </p>
              )}
            </div>

            <div className={`${taskField} xl:grow`}>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="task-description" className={taskLabel}>
                  {TASK_CREATE_STRINGS.fields.descriptionLabel}
                </label>
                <span className={taskCounter}>{description.length} / 5000</span>
              </div>
              <textarea
                id="task-description"
                className={`${taskTextarea} min-h-[64px] xl:grow`}
                value={description}
                maxLength={5000}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={TASK_CREATE_STRINGS.fields.descriptionPlaceholder}
                rows={2}
              />
            </div>

            <div className={taskField}>
              {remarksOpen || remarks.trim().length > 0 ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="task-remarks" className={taskLabel}>
                      {TASK_CREATE_STRINGS.fields.remarksLabel}
                      <span className={`hidden sm:inline ${taskLabelNote}`}>
                        · {TASK_CREATE_STRINGS.fields.remarksHelper}
                      </span>
                    </label>
                    <span className="flex items-center gap-2">
                      <span className={taskCounter}>{remarks.length} / 2000</span>
                      {remarks.trim().length === 0 && (
                        <button
                          type="button"
                          className="text-[10.5px] font-semibold text-ink-secondary underline-offset-2 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          aria-expanded
                          aria-controls="task-remarks"
                          onClick={() => setRemarksOpen(false)}
                        >
                          {TASK_CREATE_STRINGS.fields.remarksHide}
                        </button>
                      )}
                    </span>
                  </div>
                  <textarea
                    ref={remarksRef}
                    id="task-remarks"
                    className={`${taskTextarea} min-h-[44px]`}
                    value={remarks}
                    maxLength={2000}
                    onChange={(event) => setRemarks(event.target.value)}
                    placeholder={TASK_CREATE_STRINGS.fields.remarksPlaceholder}
                    rows={2}
                  />
                </>
              ) : (
                <button
                  type="button"
                  aria-expanded={false}
                  aria-controls="task-remarks"
                  onClick={() => setRemarksOpen(true)}
                  className="flex h-9 w-full items-center gap-1.5 rounded-[9px] border border-dashed border-line bg-field/40 px-3 text-left text-[11.5px] font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-field focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <PlusIcon size={12} aria-hidden="true" />
                  <span>{TASK_CREATE_STRINGS.fields.remarksLabel}</span>
                  <span className={taskLabelNote}>
                    · {TASK_CREATE_STRINGS.fields.remarksOptional}
                  </span>
                  <ChevronDownIcon size={13} className="ml-auto shrink-0 text-ink-muted" />
                </button>
              )}
            </div>
          </TaskFormCard>

          <TaskFormCard
            id="assignment"
            step={2}
            title={TASK_CREATE_STRINGS.sections.assignmentOwnership}
            note={TASK_CREATE_STRINGS.sections.assignmentOwnershipSubtitle}
            icon={<ContactsIcon size={16} />}
          >
            <div className="grid min-w-0 gap-2.5 sm:grid-cols-2">
              {assignmentModeField}
              {scopeField}
              {!isEveryone && strategyField}
              {!isEveryone && completionModeField}
            </div>

            {isEveryone ? (
              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="grid min-w-0 gap-2.5 sm:grid-cols-2">
                  <div className={taskField}>
                    <span className={taskLabel}>Recipient Target</span>
                    <GlideSelect
                      options={RECIPIENT_MODE_OPTIONS}
                      value={recipientMode}
                      onChange={(next) => handleRecipientModeChange(next)}
                      ariaLabel="Recipient Target"
                      variant="field"
                      size="auto"
                      className="w-full"
                      triggerClassName={taskSelectTrigger}
                    />
                    <p className={taskHelper}>
                      {recipientModeHelper(recipientMode, scope, viewer?.role)}
                    </p>
                  </div>
                  <div className={taskField}>
                    <span className={taskLabel}>Recipient Scope</span>
                    <TaskFormSegmented
                      label="Recipient Scope"
                      value={scope}
                      onChange={(next) => handleScopeChange(next)}
                      options={[
                        { value: "TEAM", label: "Team" },
                        { value: "GLOBAL", label: "Global" },
                      ]}
                    />
                    <p className={taskHelper}>
                      {scope === "TEAM"
                        ? "Targets are limited to the selected Team."
                        : "Targets are drawn from across the organization."}
                    </p>
                  </div>
                  {scope === "TEAM" && teamField}
                </div>

                {recipientMode === "SELECTED_INDIVIDUALS" && (
                  <BulkRecipientPicker
                    scope={scope === "GLOBAL" ? "GLOBAL" : "TEAM"}
                    teamId={selectedTeam?.id ?? null}
                    selected={selectedRecipients}
                    onChange={setSelectedRecipients}
                    disabled={pending}
                  />
                )}

                <p className={taskCallout}>
                  Each selected recipient receives an independent review Task. Dynamic recipient
                  groups are recalculated for every recurring occurrence; selected individuals are
                  revalidated every time.
                </p>

                <EveryoneRecipientsPreview
                  scope={scope === "GLOBAL" ? "GLOBAL" : "TEAM"}
                  teamSelected={Boolean(selectedTeam)}
                  status={bulkPreview.status}
                  data={bulkPreview.data}
                  message={bulkPreview.message}
                  onRefresh={bulkPreview.refresh}
                />
              </div>
            ) : (
              <div className="grid min-w-0 gap-2.5 sm:grid-cols-2">
                {scope === "TEAM" ? teamField : globalScopeField}
                {assigneeField}
              </div>
            )}
          </TaskFormCard>

          <TaskFormCard
            id="timeline"
            step={3}
            title={TASK_CREATE_STRINGS.sections.timelinePriority}
            note={TASK_CREATE_STRINGS.sections.timelinePrioritySubtitle}
            icon={<CalendarIcon size={16} />}
          >
            <div className="grid min-w-0 gap-2.5 sm:grid-cols-2 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.25fr)_minmax(0,0.85fr)]">
              <div className={taskField}>
                <label htmlFor="task-priority" className={taskLabel}>
                  {TASK_CREATE_STRINGS.fields.priorityLabel}
                  <span className={taskRequired}>*</span>
                </label>
                <GlideSelect
                  id="task-priority"
                  options={PRIORITY_SELECT_OPTIONS}
                  value={priority}
                  onChange={(next) => setPriority(next as TaskPriority)}
                  ariaLabel={TASK_CREATE_STRINGS.fields.priorityLabel}
                  leadingIcon={
                    <span
                      aria-hidden="true"
                      className={`size-2 rounded-full ${priorityDotClass[priority]}`}
                    />
                  }
                  variant="field"
                  size="auto"
                  className="w-full"
                  triggerClassName={taskSelectTrigger}
                />
              </div>

              <div className={taskField}>
                <label htmlFor="task-due-at" className={taskLabel}>
                  {TASK_CREATE_STRINGS.fields.dueAtLabel}
                  {isEveryone && <span className={taskRequired}>*</span>}
                </label>
                <DateTimePicker
                  id="task-due-at"
                  value={dueAt}
                  onChange={(val) => setDueAt(val)}
                  placeholder={TASK_CREATE_STRINGS.fields.dueAtPlaceholder}
                  ariaLabel={TASK_CREATE_STRINGS.fields.dueAtAriaLabel}
                  placement="top"
                  align="right"
                  className="rounded-[10px] focus-within:ring-2 focus-within:ring-brand/40"
                />
              </div>

              <div className={taskField}>
                <label htmlFor="task-recurrence" className={taskLabel}>
                  {TASK_CREATE_STRINGS.recurrence.sectionLabel}
                </label>
                <GlideSelect
                  id="task-recurrence"
                  options={RECURRENCE_SELECT_OPTIONS}
                  value={recurrenceFrequency}
                  disabled={adminEveryoneRecurrenceBlocked}
                  ariaLabel={TASK_CREATE_STRINGS.recurrence.sectionLabel}
                  leadingIcon={<HistoryIcon size={14} />}
                  onChange={(nextValue) => {
                    const next = nextValue as RecurrenceSelection;
                    if (adminEveryoneRecurrenceBlocked) return;
                    setRecurrenceFrequency(next);
                    if (next !== "NONE") {
                      setAssignmentStrategy("DIRECT_ASSIGN");
                    } else if (scope !== "GLOBAL") {
                      setResponsibleMember(null);
                    }
                  }}
                  variant="field"
                  size="auto"
                  className="w-full"
                  triggerClassName={taskSelectTrigger}
                />
                {recurrenceFrequency !== "NONE" && (
                  <p className={taskHelper}>
                    {recurrenceFrequency === "WEEKLY"
                      ? TASK_CREATE_STRINGS.recurrence.modeWeeklyDescription
                      : TASK_CREATE_STRINGS.recurrence.modeMonthlyDescription}
                  </p>
                )}
                {adminEveryoneRecurrenceBlocked && (
                  <p className={taskHelper}>
                    {TASK_CREATE_STRINGS.recurrence.notAvailableForAdminEveryone}
                  </p>
                )}
              </div>
            </div>

            {recurrenceFrequency !== "NONE" && (
              <p className={taskCallout}>{TASK_CREATE_STRINGS.recurrence.infoCallout}</p>
            )}
          </TaskFormCard>
        </div>

        {/* Right column - support, preview and settings */}
        <div data-task-column="aside" className="flex min-w-0 flex-col gap-1">
          {canUseAiDraft && (
            <TaskAsidePanel
              id="ai"
              className="border-brand/25 bg-brand-soft/25 xl:grow dark:bg-linear-to-b dark:from-brand/10 dark:to-transparent"
              title={TASK_CREATE_STRINGS.ai.sectionTitle}
              note={TASK_CREATE_STRINGS.ai.sectionSubtitle}
              icon={<SparklesIcon size={16} />}
              badge={
                <span className="rounded-full border border-brand/30 bg-brand-soft px-1.5 py-0.5 text-[9px] font-bold tracking-[0.06em] text-brand uppercase">
                  {TASK_CREATE_STRINGS.ai.badge}
                </span>
              }
            >
              <div className={`${taskField} xl:grow`}>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="task-ai-prompt" className={taskLabel}>
                    {TASK_CREATE_STRINGS.ai.promptLabel}
                  </label>
                  <span className={taskCounter}>
                    {aiPrompt.length} / {AI_DRAFT_PROMPT_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  id="task-ai-prompt"
                  className={`${taskTextarea} min-h-[48px] border-brand/35 xl:grow`}
                  value={aiPrompt}
                  maxLength={AI_DRAFT_PROMPT_MAX_LENGTH}
                  onChange={(event) => {
                    setAiPrompt(event.target.value);
                    if (aiError) setAiError(null);
                  }}
                  placeholder={TASK_CREATE_STRINGS.ai.promptPlaceholder}
                  rows={2}
                />
                <div className="flex items-start justify-between gap-2">
                  <p className={taskHelper}>{TASK_CREATE_STRINGS.ai.promptHelper}</p>
                  <button
                    type="button"
                    className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[8px] border border-brand/40 bg-brand-soft px-2.5 text-[11px] font-bold text-brand transition-colors hover:bg-brand hover:text-ink-onbrand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label={TASK_CREATE_STRINGS.ai.generate}
                    aria-busy={aiPending}
                    onClick={() => {
                      void generateAndFill();
                    }}
                    // Staying enabled while pending lets a second prompt abort the
                    // in-flight request; the request-id guard rejects stale results.
                    disabled={!aiPromptReady}
                  >
                    {aiPending ? (
                      <>
                        <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        <span>{TASK_CREATE_STRINGS.ai.generating}</span>
                      </>
                    ) : (
                      <>
                        <SparklesIcon size={13} />
                        <span>{TASK_CREATE_STRINGS.ai.generate}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {aiError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[8px] border border-critical/40 bg-critical/10 px-2.5 py-2 text-[11.5px] leading-snug text-ink"
                >
                  <span aria-hidden="true" className="text-critical">
                    !
                  </span>
                  <p className="min-w-0">{aiError}</p>
                </div>
              )}

              {aiFilled && (
                <div
                  role="status"
                  className="flex items-start justify-between gap-2 rounded-[8px] border border-positive/35 bg-positive/10 px-2.5 py-2 text-[11.5px] leading-snug text-ink"
                >
                  <p className="min-w-0">{TASK_CREATE_STRINGS.ai.filled}</p>
                  <button
                    type="button"
                    className="shrink-0 font-semibold text-brand underline-offset-2 hover:underline disabled:opacity-60"
                    onClick={undoAiFill}
                    disabled={aiPending}
                  >
                    {TASK_CREATE_STRINGS.ai.undo}
                  </button>
                </div>
              )}

              <p className={taskHelper}>{TASK_CREATE_STRINGS.ai.disclaimer}</p>
            </TaskAsidePanel>
          )}

          <TaskSummaryPanel
            className="xl:grow"
            title={title}
            assignee={summaryAssignee}
            assigneeHint={summaryAssigneeHint}
            team={
              scope === "TEAM"
                ? (selectedTeam?.name ?? null)
                : TASK_CREATE_STRINGS.summary.globalScope
            }
            priority={priority}
            dueAt={dueAt}
            dueLabel={dueAt ? formatDateTimeDisplay(dueAt) : null}
            recurrenceLabel={recurrenceLabel}
          />
          <TaskAsidePanel
            id="settings"
            title={TASK_CREATE_STRINGS.settings.title}
            note={TASK_CREATE_STRINGS.settings.subtitle}
            icon={<SettingsIcon size={16} />}
          >
            <div className="flex min-w-0 flex-col gap-1.5">
              <TaskToggle
                id="task-reminder-toggle"
                checked={reminderEnabled}
                onChange={setReminderEnabled}
                label={TASK_CREATE_STRINGS.settings.deadlineReminder}
                note={
                  showReminderToggle
                    ? TASK_CREATE_STRINGS.reminder.enableLabel
                    : TASK_CREATE_STRINGS.reminder.onlyForRecurring
                }
                disabled={!showReminderToggle}
              />
              {showReminderToggle &&
                (reminderEnabled ? (
                  hasDueDate ? (
                    <div className={taskField}>
                      <label htmlFor="reminder-lead-minutes" className={taskLabel}>
                        {TASK_CREATE_STRINGS.reminder.leadTimeLabel}
                      </label>
                      <GlideSelect
                        id="reminder-lead-minutes"
                        options={REMINDER_LEAD_SELECT_OPTIONS}
                        value={String(reminderLeadMinutes)}
                        onChange={(next) => setReminderLeadMinutes(Number(next))}
                        ariaLabel={TASK_CREATE_STRINGS.reminder.leadTimeLabel}
                        leadingIcon={<ClockIcon size={14} />}
                        variant="field"
                        size="auto"
                        className="w-full"
                        triggerClassName={taskSelectTrigger}
                      />
                      <p className={taskHelper}>{TASK_CREATE_STRINGS.reminder.leadTimeHelper}</p>
                    </div>
                  ) : (
                    <p className={taskHelper}>{TASK_CREATE_STRINGS.reminder.requiresDueDate}</p>
                  )
                ) : hasDueDate ? (
                  <p className={taskHelper}>{TASK_CREATE_STRINGS.reminder.enableHelper}</p>
                ) : (
                  <p className={taskHelper}>{TASK_CREATE_STRINGS.reminder.requiresDueDate}</p>
                ))}
            </div>

            {!isEveryone && scope === "GLOBAL" && (
              <div className="flex min-w-0 flex-col gap-2 border-t border-line pt-2.5">
                <TaskToggle
                  id="task-broadcast-toggle"
                  checked={notifyAll}
                  onChange={setNotifyAll}
                  label={TASK_CREATE_STRINGS.fields.distributionNotifyAll}
                  note={TASK_CREATE_STRINGS.fields.distributionNotifyAllHelper}
                />

                {notifyAll && (
                  <>
                    <div className={taskField}>
                      <span className={taskLabel}>
                        {TASK_CREATE_STRINGS.distribution.scheduleLabel}
                      </span>
                      {recurrenceFrequency !== "NONE" ? (
                        <p className={taskCallout}>
                          {TASK_CREATE_STRINGS.distribution.recurringLeadTimeOnly}
                        </p>
                      ) : (
                        <TaskFormSegmented
                          label={TASK_CREATE_STRINGS.distribution.scheduleLabel}
                          value={distributionMode}
                          onChange={setDistributionMode}
                          options={DISTRIBUTION_MODES}
                        />
                      )}
                      <p className={taskHelper}>
                        {recurrenceFrequency !== "NONE"
                          ? TASK_CREATE_STRINGS.distribution.modeLeadTimeDescription
                          : distributionMode === "IMMEDIATE"
                            ? TASK_CREATE_STRINGS.distribution.modeImmediateDescription
                            : distributionMode === "SCHEDULED"
                              ? TASK_CREATE_STRINGS.distribution.modeScheduledDescription
                              : TASK_CREATE_STRINGS.distribution.modeLeadTimeDescription}
                      </p>
                    </div>

                    {recurrenceFrequency === "NONE" && distributionMode === "SCHEDULED" && (
                      <div className={taskField}>
                        <label htmlFor="distribution-scheduled-at" className={taskLabel}>
                          {TASK_CREATE_STRINGS.distribution.scheduledAtLabel}
                        </label>
                        <DateTimePicker
                          id="distribution-scheduled-at"
                          value={distributionScheduledAt}
                          onChange={(val) => setDistributionScheduledAt(val)}
                          placeholder={TASK_CREATE_STRINGS.distribution.scheduledAtPlaceholder}
                          ariaLabel={TASK_CREATE_STRINGS.distribution.scheduledAtAriaLabel}
                          placement="top"
                          align="right"
                          className="rounded-[10px] focus-within:ring-2 focus-within:ring-brand/40"
                        />
                        <p className={taskHelper}>
                          {TASK_CREATE_STRINGS.distribution.scheduledAtHelper}
                        </p>
                      </div>
                    )}

                    {(recurrenceFrequency !== "NONE" || distributionMode === "LEAD_TIME") &&
                      (hasDueDate ? (
                        <div className={taskField}>
                          <label htmlFor="distribution-lead-minutes" className={taskLabel}>
                            {TASK_CREATE_STRINGS.distribution.leadTimeLabel}
                          </label>
                          <GlideSelect
                            id="distribution-lead-minutes"
                            options={DISTRIBUTION_LEAD_SELECT_OPTIONS}
                            value={String(distributionLeadMinutes)}
                            onChange={(next) => setDistributionLeadMinutes(Number(next))}
                            ariaLabel={TASK_CREATE_STRINGS.distribution.leadTimeLabel}
                            leadingIcon={<ClockIcon size={14} />}
                            variant="field"
                            size="auto"
                            className="w-full"
                            triggerClassName={taskSelectTrigger}
                          />
                          <p className={taskHelper}>
                            {TASK_CREATE_STRINGS.distribution.leadTimeHelper}
                          </p>
                        </div>
                      ) : (
                        <p className={taskCallout}>
                          {TASK_CREATE_STRINGS.distribution.leadTimeRequiresDueDate}
                        </p>
                      ))}
                  </>
                )}
              </div>
            )}

            {!isEveryone && scope === "GLOBAL" && notifyAll && (
              <p className="flex items-start gap-1.5 text-[10.5px] leading-snug text-ink-muted">
                <BellIcon size={12} className="mt-0.5 shrink-0" />
                <span>{TASK_CREATE_STRINGS.distribution.infoCallout}</span>
              </p>
            )}
          </TaskAsidePanel>

          <TaskTipsPanel />
        </div>
      </div>
    </form>
  );
};
