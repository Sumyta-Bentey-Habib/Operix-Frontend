"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { OPEN_OPS_STRINGS } from "../../constants/open-ops-constants";
import { useOpenOpsWorkspace } from "../../hooks/use-open-ops-workspace";
import type { AssistantConversation } from "../../types/open-ops.types";
import { getGreetingName } from "../../utils/open-ops-format";
import { ConversationHeader } from "../ConversationHeader/ConversationHeader";
import { ConversationSidebar } from "../ConversationSidebar/ConversationSidebar";
import {
  DeleteConversationDialog,
  RenameConversationDialog,
} from "../ConversationDialogs/ConversationDialogs";
import { MessageList } from "../MessageList/MessageList";
import { OpenOpsComposer } from "../OpenOpsComposer/OpenOpsComposer";
import {
  AccountBlockedState,
  OpenOpsLoadingShell,
  OpenOpsNotice,
} from "../OpenOpsStates/OpenOpsStates";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

interface MobileHistoryDrawerProps {
  children: React.ReactNode;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const MobileHistoryDrawer: React.FC<MobileHistoryDrawerProps> = ({
  children,
  onClose,
  triggerRef,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const trigger = triggerRef.current;
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [onClose, triggerRef]);

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
      <div aria-hidden="true" className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={OPEN_OPS_STRINGS.mobileHistoryTitle}
        className="absolute inset-y-0 left-0 flex w-[min(88vw,320px)] flex-col border-r border-line bg-elevated p-2 shadow-[var(--dropdown-shadow)]"
      >
        <div className="flex shrink-0 items-center justify-between px-1 pb-2 pt-1">
          <h2 className="text-[13px] font-semibold text-ink">
            {OPEN_OPS_STRINGS.mobileHistoryTitle}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={OPEN_OPS_STRINGS.closeHistory}
            className="grid size-8 place-items-center rounded-[9px] border border-line bg-elevated text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            ✕
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
};

export const OpenOpsWorkspace: React.FC = () => {
  const { viewer, profile } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [initialConversationId] = useState<string | null>(
    () => searchParams?.get("conversation") ?? null,
  );
  const historyTriggerRef = useRef<HTMLButtonElement>(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<AssistantConversation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssistantConversation | null>(null);

  const handleConversationChange = useCallback(
    (conversationId: string | null) => {
      router.replace(
        conversationId
          ? `/open-ops?conversation=${encodeURIComponent(conversationId)}`
          : "/open-ops",
      );
    },
    [router],
  );

  const workspace = useOpenOpsWorkspace({
    viewer,
    initialConversationId,
    onConversationChange: handleConversationChange,
  });

  const openHistory = useCallback(() => setHistoryOpen(true), []);
  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  const capabilityText =
    viewer?.role === "MEMBER"
      ? OPEN_OPS_STRINGS.memberCapabilities
      : OPEN_OPS_STRINGS.adminCapabilities;

  const selectConversation = useCallback(
    (conversationId: string) => {
      closeHistory();
      workspace.selectConversation(conversationId);
    },
    [closeHistory, workspace],
  );

  const newChat = useCallback(() => {
    void workspace.createConversation().then((created) => {
      if (created) closeHistory();
    });
  }, [closeHistory, workspace]);

  const openRename = useCallback(
    (conversation: AssistantConversation) => {
      workspace.clearActionError();
      setRenameTarget(conversation);
    },
    [workspace],
  );

  const openDelete = useCallback(
    (conversation: AssistantConversation) => {
      workspace.clearActionError();
      setDeleteTarget(conversation);
    },
    [workspace],
  );

  const closeRename = useCallback(() => {
    setRenameTarget(null);
    workspace.clearActionError();
  }, [workspace]);

  const closeDelete = useCallback(() => {
    setDeleteTarget(null);
    workspace.clearActionError();
  }, [workspace]);

  if (!viewer) {
    return <OpenOpsLoadingShell />;
  }

  if (viewer.status !== "ACTIVE") {
    return <AccountBlockedState status={viewer.status} />;
  }

  const conversationBlocked =
    workspace.selectedConversationId !== null &&
    (workspace.conversationLoading ||
      workspace.messagesLoading ||
      Boolean(workspace.conversationError) ||
      Boolean(workspace.messagesError));
  const composerDisabled =
    workspace.sending || conversationBlocked || workspace.creating || workspace.deletingId !== null;
  const composerDisabledReason = workspace.sending
    ? "Open Ops is answering. Wait for the response before sending another message."
    : workspace.deletingId !== null
      ? "Conversation is being deleted…"
      : workspace.conversationLoading || workspace.messagesLoading
        ? "Loading conversation history…"
        : workspace.conversationError
          ? "Retry loading the conversation before sending."
          : workspace.selectedConversationId && workspace.messagesError
            ? "Retry loading messages before sending."
            : null;

  const canStartChat =
    !workspace.sending &&
    !workspace.creating &&
    !workspace.conversationLoading &&
    !workspace.messagesLoading;

  const sidebar = (
    <ConversationSidebar
      conversations={workspace.conversations}
      selectedId={workspace.selectedConversationId}
      listStatus={workspace.listStatus}
      listError={workspace.listError}
      hasMore={workspace.hasMoreConversations}
      loadingMore={workspace.listLoadingMore}
      total={workspace.listMeta.total}
      creating={workspace.creating}
      onNewChat={newChat}
      onSelect={selectConversation}
      onRename={openRename}
      onDelete={openDelete}
      onRetry={() => void workspace.retryConversations()}
      onLoadMore={() => void workspace.loadMoreConversations()}
      className="hidden lg:flex"
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-open-ops="">
      {workspace.notice && (
        <OpenOpsNotice message={workspace.notice} onDismiss={workspace.dismissNotice} />
      )}

      {workspace.actionError && !renameTarget && !deleteTarget && (
        <div
          role="alert"
          className="mx-3 mt-2 flex items-center justify-between gap-2 rounded-[10px] border border-[rgba(239,68,68,0.35)] bg-brand-soft px-2.5 py-2 sm:mx-4"
        >
          <p className="min-w-0 break-words text-[12px] text-ink">{workspace.actionError}</p>
          <button
            type="button"
            onClick={workspace.clearActionError}
            className="shrink-0 rounded-[7px] px-1.5 py-0.5 text-[11px] font-semibold text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {OPEN_OPS_STRINGS.dismiss}
          </button>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[272px_minmax(0,1fr)]">
        {sidebar}

        <section
          aria-label="Open Ops chat"
          className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[14px] border border-line bg-elevated"
        >
          <ConversationHeader
            conversation={workspace.activeConversation}
            capabilityText={capabilityText}
            onOpenHistory={openHistory}
            historyButtonRef={historyTriggerRef}
            onRename={openRename}
            onDelete={openDelete}
          />

          <MessageList
            messages={workspace.messages}
            profileName={getGreetingName(profile?.name)}
            role={viewer.role}
            hasConversation={workspace.activeConversation !== null}
            loading={workspace.messagesLoading || workspace.conversationLoading}
            loadingOlder={workspace.messagesLoadingOlder}
            hasOlder={workspace.hasOlderMessages}
            error={workspace.conversationError ?? workspace.messagesError}
            olderError={workspace.olderMessagesError}
            onLoadOlder={() => void workspace.loadOlderMessages()}
            onRetry={workspace.retryConversation}
            sending={workspace.sending}
            pendingTurn={workspace.pendingTurn}
            onUseExample={workspace.setDraft}
            canStartChat={canStartChat}
          />

          <OpenOpsComposer
            value={workspace.draft}
            onChange={workspace.setDraft}
            onSend={() => void workspace.sendMessage()}
            onRetry={() => void workspace.retrySend()}
            sending={workspace.sending}
            disabled={composerDisabled}
            disabledReason={composerDisabledReason}
            error={workspace.sendError}
            rateLimitRemaining={workspace.rateLimitRemaining}
          />
        </section>
      </div>

      {historyOpen && (
        <MobileHistoryDrawer onClose={closeHistory} triggerRef={historyTriggerRef}>
          <ConversationSidebar
            conversations={workspace.conversations}
            selectedId={workspace.selectedConversationId}
            listStatus={workspace.listStatus}
            listError={workspace.listError}
            hasMore={workspace.hasMoreConversations}
            loadingMore={workspace.listLoadingMore}
            total={workspace.listMeta.total}
            creating={workspace.creating}
            onNewChat={newChat}
            onSelect={selectConversation}
            onRename={openRename}
            onDelete={openDelete}
            onRetry={() => void workspace.retryConversations()}
            onLoadMore={() => void workspace.loadMoreConversations()}
            className="min-h-0 flex-1 rounded-none border-0"
          />
        </MobileHistoryDrawer>
      )}

      {renameTarget && (
        <RenameConversationDialog
          conversationTitle={renameTarget.title}
          pending={workspace.renamingId === renameTarget.id}
          error={workspace.actionError}
          onClose={closeRename}
          onSubmit={async (title) => {
            const ok = await workspace.renameConversation(renameTarget.id, title);
            if (ok) {
              setRenameTarget(null);
              workspace.clearActionError();
            }
          }}
        />
      )}

      {deleteTarget && (
        <DeleteConversationDialog
          conversationTitle={deleteTarget.title}
          pending={workspace.deletingId === deleteTarget.id}
          error={workspace.actionError}
          onClose={closeDelete}
          onConfirm={async () => {
            const ok = await workspace.deleteConversation(deleteTarget.id);
            if (ok) {
              setDeleteTarget(null);
              workspace.clearActionError();
            }
          }}
        />
      )}
    </div>
  );
};
