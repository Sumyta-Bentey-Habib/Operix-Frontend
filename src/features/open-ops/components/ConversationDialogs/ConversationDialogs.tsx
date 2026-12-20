"use client";

import React, { useId, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { OPEN_OPS_STRINGS, OPEN_OPS_TITLE_MAX_LENGTH } from "../../constants/open-ops-constants";
import { OPEN_OPS_FOCUS_RING } from "../ConversationSidebar/ConversationRowActions";

export interface RenameConversationDialogProps {
  conversationTitle: string;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (title: string) => Promise<void>;
}

export const RenameConversationDialog: React.FC<RenameConversationDialogProps> = ({
  conversationTitle,
  pending,
  error,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState(conversationTitle);
  const inputId = useId();
  const trimmed = title.trim();
  const invalid = trimmed.length < 1 || trimmed.length > OPEN_OPS_TITLE_MAX_LENGTH;

  const close = (): void => {
    if (!pending) onClose();
  };

  return (
    <Modal open title={OPEN_OPS_STRINGS.renameTitle} onClose={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (pending || invalid) return;
          void onSubmit(trimmed);
        }}
        className="flex flex-col gap-3"
      >
        <div>
          <label htmlFor={inputId} className="block text-[12px] font-semibold text-ink-secondary">
            {OPEN_OPS_STRINGS.renameLabel}
          </label>
          <input
            id={inputId}
            value={title}
            onChange={(event) =>
              setTitle(event.target.value.slice(0, OPEN_OPS_TITLE_MAX_LENGTH + 1))
            }
            maxLength={OPEN_OPS_TITLE_MAX_LENGTH}
            autoFocus
            disabled={pending}
            aria-invalid={invalid || undefined}
            className="mt-1 h-10 w-full rounded-[10px] border border-line bg-field px-3 text-[13px] text-ink outline-none focus-visible:border-line-strong disabled:opacity-70"
          />
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[11px] text-ink-muted">
              {trimmed.length < 1 ? OPEN_OPS_STRINGS.renameRequired : "1–80 characters"}
            </p>
            <p className="text-[11px] tabular-nums text-ink-muted">
              {title.length}/{OPEN_OPS_TITLE_MAX_LENGTH}
            </p>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[9px] border border-line bg-subtle px-2.5 py-2 text-[12px] text-critical"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={close}
            disabled={pending}
            className={[
              "h-9 rounded-[9px] border border-line bg-elevated px-3 text-[12.5px] font-semibold text-ink hover:bg-hover disabled:opacity-55",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            {OPEN_OPS_STRINGS.cancel}
          </button>
          <button
            type="submit"
            disabled={pending || invalid}
            className={[
              "h-9 rounded-[9px] bg-brand px-3.5 text-[12.5px] font-semibold text-ink-inverse hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-55",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            {pending ? OPEN_OPS_STRINGS.renameSaving : OPEN_OPS_STRINGS.renameSave}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export interface DeleteConversationDialogProps {
  conversationTitle: string;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const DeleteConversationDialog: React.FC<DeleteConversationDialogProps> = ({
  conversationTitle,
  pending,
  error,
  onClose,
  onConfirm,
}) => {
  const close = (): void => {
    if (!pending) onClose();
  };

  return (
    <Modal open title={OPEN_OPS_STRINGS.deleteTitle} onClose={close}>
      <div className="flex flex-col gap-3">
        <p className="text-[13px] leading-relaxed text-ink-secondary">
          Delete <strong className="font-semibold text-ink">“{conversationTitle}”</strong>? This
          permanently removes the conversation and all its messages. This action cannot be undone.
        </p>

        {error && (
          <p
            role="alert"
            className="rounded-[9px] border border-line bg-subtle px-2.5 py-2 text-[12px] text-critical"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={close}
            disabled={pending}
            data-autofocus
            className={[
              "h-9 rounded-[9px] border border-line bg-elevated px-3 text-[12.5px] font-semibold text-ink hover:bg-hover disabled:opacity-55",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            {OPEN_OPS_STRINGS.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!pending) void onConfirm();
            }}
            disabled={pending}
            className={[
              "h-9 rounded-[9px] bg-brand px-3.5 text-[12.5px] font-semibold text-ink-inverse hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-55",
              OPEN_OPS_FOCUS_RING,
            ].join(" ")}
          >
            {pending ? OPEN_OPS_STRINGS.deleteDeleting : OPEN_OPS_STRINGS.deleteConfirm}
          </button>
        </div>
      </div>
    </Modal>
  );
};
