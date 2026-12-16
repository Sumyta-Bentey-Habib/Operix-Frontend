"use client";

import { useState, type FormEvent } from "react";
import { DatePicker } from "@/components/ui/DatePicker";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { Modal } from "@/components/ui/Modal";
import { CATEGORY_OPTIONS, PRIORITY_OPTIONS, TODO_STRINGS } from "../../constants/todo-strings";
import type {
  CreateTodoInput,
  TodoCategory,
  TodoItem,
  TodoPriority,
  UpdateTodoInput,
} from "../../types/todo.types";

interface TodoFormProps {
  initialData?: TodoItem | null;
  onClose: () => void;
  onSubmit: (data: CreateTodoInput | UpdateTodoInput) => void;
  isSubmitting?: boolean;
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]";

const FIELD_CLASS = [
  "w-full rounded-[10px] border border-line bg-field px-3 text-[12px] text-ink outline-none",
  "transition-colors motion-reduce:transition-none placeholder:text-ink-muted",
  "focus:border-brand focus:ring-2 focus:ring-[var(--primary-emerald-glow)]",
  "disabled:cursor-not-allowed disabled:opacity-60",
  "[color-scheme:light] dark:[color-scheme:dark]",
].join(" ");

const LABEL_CLASS = "text-[12px] leading-tight font-semibold text-ink";

const TodoForm = ({ initialData, onClose, onSubmit, isSubmitting }: TodoFormProps) => {
  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [priority, setPriority] = useState<TodoPriority>(initialData?.priority || "MEDIUM");
  const [category, setCategory] = useState<TodoCategory>(initialData?.category || "GENERAL");
  const [dueDate, setDueDate] = useState(initialData?.dueDate || "");
  const [tagsInput, setTagsInput] = useState(initialData?.tags?.join(", ") || "");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) {
      if (!title.trim()) {
        setError(TODO_STRINGS.errors.titleRequired);
      }
      return;
    }

    const parsedTags = tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      priority,
      category,
      dueDate: dueDate || null,
      tags: parsedTags,
    });

    onClose();
  };

  const isEditing = Boolean(initialData);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="todo-title" className={LABEL_CLASS}>
          {TODO_STRINGS.modal.titleLabel} *
        </label>
        <input
          id="todo-title"
          type="text"
          className={`${FIELD_CLASS} h-9`}
          placeholder={TODO_STRINGS.modal.titlePlaceholder}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError(null);
          }}
          disabled={isSubmitting}
          maxLength={180}
          autoFocus
        />
        {error && (
          <span role="alert" className="text-[11px] font-medium text-critical">
            {error}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="todo-desc" className={LABEL_CLASS}>
          {TODO_STRINGS.modal.descriptionLabel}
        </label>
        <textarea
          id="todo-desc"
          className={`${FIELD_CLASS} min-h-[84px] resize-y py-2 leading-relaxed`}
          placeholder={TODO_STRINGS.modal.descriptionPlaceholder}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={isSubmitting}
          maxLength={2000}
          rows={3}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="todo-priority" className={LABEL_CLASS}>
            {TODO_STRINGS.modal.priorityLabel}
          </label>
          <GlideSelect
            id="todo-priority"
            options={PRIORITY_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
            value={priority}
            onChange={(value) => setPriority(value as TodoPriority)}
            disabled={isSubmitting}
            variant="field"
            size="auto"
            ariaLabel={TODO_STRINGS.modal.priorityLabel}
            triggerClassName="h-9 w-full rounded-[10px] px-3 text-[12px] text-ink"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="todo-category" className={LABEL_CLASS}>
            {TODO_STRINGS.modal.categoryLabel}
          </label>
          <GlideSelect
            id="todo-category"
            options={CATEGORY_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
            value={category}
            onChange={(value) => setCategory(value as TodoCategory)}
            disabled={isSubmitting}
            variant="field"
            size="auto"
            ariaLabel={TODO_STRINGS.modal.categoryLabel}
            triggerClassName="h-9 w-full rounded-[10px] px-3 text-[12px] text-ink"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="todo-due-date" className={LABEL_CLASS}>
            {TODO_STRINGS.modal.dueDateLabel}
          </label>
          <DatePicker
            id="todo-due-date"
            mode="single"
            value={dueDate}
            onChangeDate={(date) => setDueDate(date)}
            placeholder="Select due date"
            ariaLabel={TODO_STRINGS.modal.dueDateLabel}
            disabled={isSubmitting}
            align="left"
            placement="top"
            fullWidth
            closeOnSelect
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="todo-tags" className={LABEL_CLASS}>
            {TODO_STRINGS.modal.tagsLabel}
          </label>
          <input
            id="todo-tags"
            type="text"
            className={`${FIELD_CLASS} h-9`}
            placeholder={TODO_STRINGS.modal.tagsPlaceholder}
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="mt-1 flex justify-end gap-2 border-t border-line-subtle pt-3.5">
        <button
          type="button"
          className={`inline-flex h-9 items-center justify-center rounded-[10px] border border-line bg-elevated px-3 text-[12px] font-semibold text-ink transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
          onClick={onClose}
          disabled={isSubmitting}
        >
          {TODO_STRINGS.actions.cancel}
        </button>
        <button
          type="submit"
          className={`inline-flex h-9 items-center justify-center rounded-[10px] border border-brand bg-brand px-3.5 text-[12px] font-semibold text-ink-inverse transition-colors motion-reduce:transition-none hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
          disabled={!title.trim() || isSubmitting}
        >
          {isSubmitting
            ? TODO_STRINGS.saving
            : isEditing
              ? TODO_STRINGS.actions.save
              : TODO_STRINGS.actions.create}
        </button>
      </div>
    </form>
  );
};

export interface TodoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTodoInput | UpdateTodoInput) => void;
  initialData?: TodoItem | null;
  isSubmitting?: boolean;
}

export const TodoModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isSubmitting,
}: TodoModalProps) => {
  const isEditing = Boolean(initialData);

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={isEditing ? TODO_STRINGS.modal.editTitle : TODO_STRINGS.modal.createTitle}
    >
      <TodoForm
        key={initialData?.id ?? (isOpen ? "open-new" : "closed")}
        initialData={initialData}
        onClose={onClose}
        onSubmit={onSubmit}
        isSubmitting={isSubmitting}
      />
    </Modal>
  );
};
