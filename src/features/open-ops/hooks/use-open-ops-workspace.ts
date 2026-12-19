"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import type { OperixViewer } from "@/types/auth";
import type { PaginationMeta } from "@/types/pagination";
import { openOpsApi } from "../api/open-ops.api";
import {
  OPEN_OPS_CONVERSATION_PAGE_SIZE,
  OPEN_OPS_MESSAGE_MAX_LENGTH,
  OPEN_OPS_MESSAGE_MIN_LENGTH,
  OPEN_OPS_MESSAGE_PAGE_SIZE,
  OPEN_OPS_NEW_CHAT_KEY,
  OPEN_OPS_STRINGS,
  OPEN_OPS_TITLE_MAX_LENGTH,
} from "../constants/open-ops-constants";
import type {
  AssistantConversation,
  AssistantConversationPage,
  AssistantMessage,
  AssistantMessagePage,
  PendingAssistantTurn,
} from "../types/open-ops.types";
import {
  getOpenOpsErrorCode,
  getOpenOpsErrorMessage,
  getOpenOpsRetryAfterSeconds,
} from "../utils/open-ops-errors";
import {
  mergeMessages,
  normalizeDraft,
  sortMessages,
  upsertConversation,
} from "../utils/open-ops-format";

type ListStatus = "idle" | "loading" | "ready" | "error";

interface SendErrorState {
  key: string;
  message: string;
}

export interface UseOpenOpsWorkspaceOptions {
  viewer: OperixViewer | null;
  initialConversationId?: string | null;
  onConversationChange?: (conversationId: string | null) => void;
}

const DEFAULT_PAGINATION_META: PaginationMeta = {
  page: 1,
  limit: OPEN_OPS_CONVERSATION_PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

export const useOpenOpsWorkspace = (options: UseOpenOpsWorkspaceOptions) => {
  const { viewer, initialConversationId, onConversationChange } = options;

  const [conversations, setConversations] = useState<AssistantConversation[]>([]);
  const [listStatus, setListStatusState] = useState<ListStatus>("idle");
  const [listError, setListError] = useState<string | null>(null);
  const [listMeta, setListMeta] = useState<PaginationMeta>(DEFAULT_PAGINATION_META);
  const [listLoadingMore, setListLoadingMore] = useState(false);

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [selectedConversation, setSelectedConversation] = useState<AssistantConversation | null>(
    null,
  );
  const [conversationLoading, setConversationLoadingState] = useState(false);
  const [conversationError, setConversationError] = useState<string | null>(null);

  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [messagesLoading, setMessagesLoadingState] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [olderMessagesError, setOlderMessagesError] = useState<string | null>(null);
  const [messagesLoadingOlder, setMessagesLoadingOlderState] = useState(false);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [pendingTurn, setPendingTurn] = useState<PendingAssistantTurn | null>(null);
  const [sendError, setSendError] = useState<SendErrorState | null>(null);
  const [rateLimitUntil, setRateLimitUntil] = useState<number | null>(null);
  const [rateLimitRemaining, setRateLimitRemaining] = useState(0);

  const [creating, setCreating] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const viewerRef = useRef(viewer);
  const onConversationChangeRef = useRef(onConversationChange);
  const initialConversationIdRef = useRef(initialConversationId);
  const previousIdentityRef = useRef<string | null>(null);
  const epochRef = useRef(0);

  const conversationsRef = useRef<AssistantConversation[]>([]);
  const selectedIdRef = useRef<string | null>(null);
  const listMetaRef = useRef<PaginationMeta>(DEFAULT_PAGINATION_META);
  const listStatusRef = useRef<ListStatus>("idle");
  const draftsRef = useRef<Record<string, string>>({});
  const oldestPageRef = useRef<number | null>(null);
  const messagesLoadingOlderRef = useRef(false);
  const conversationLoadingRef = useRef(false);
  const messagesLoadingRef = useRef(false);
  const rateLimitUntilRef = useRef<number | null>(null);

  const sendingRef = useRef(false);
  const creatingRef = useRef(false);
  const renamingRef = useRef(false);
  const deletingRef = useRef(false);
  const listLoadingMoreRef = useRef(false);

  const listControllerRef = useRef<AbortController | null>(null);
  const conversationControllerRef = useRef<AbortController | null>(null);
  const messagesControllerRef = useRef<AbortController | null>(null);
  const olderControllerRef = useRef<AbortController | null>(null);
  const conversationSeqRef = useRef(0);

  const loadConversationListRef = useRef<
    (page: number, replace: boolean, epoch?: number) => Promise<AssistantConversationPage | null>
  >(async () => null);

  const setListStatus = useCallback((next: ListStatus) => {
    listStatusRef.current = next;
    setListStatusState(next);
  }, []);

  const setConversationLoading = useCallback((next: boolean) => {
    conversationLoadingRef.current = next;
    setConversationLoadingState(next);
  }, []);

  const setMessagesLoading = useCallback((next: boolean) => {
    messagesLoadingRef.current = next;
    setMessagesLoadingState(next);
  }, []);

  const setMessagesLoadingOlder = useCallback((next: boolean) => {
    messagesLoadingOlderRef.current = next;
    setMessagesLoadingOlderState(next);
  }, []);

  const setConversationsSafe = useCallback(
    (updater: (previous: AssistantConversation[]) => AssistantConversation[]) => {
      setConversations((previous) => {
        const next = updater(previous);
        conversationsRef.current = next;
        return next;
      });
    },
    [],
  );

  const setSelectedIdSafe = useCallback((next: string | null) => {
    selectedIdRef.current = next;
    setSelectedConversationId(next);
  }, []);

  const setListMetaSafe = useCallback((meta: PaginationMeta) => {
    listMetaRef.current = meta;
    setListMeta(meta);
  }, []);

  const setDraftsSafe = useCallback(
    (updater: (previous: Record<string, string>) => Record<string, string>) => {
      setDrafts((previous) => {
        const next = updater(previous);
        draftsRef.current = next;
        return next;
      });
    },
    [],
  );

  const setOldestPageSafe = useCallback((value: number | null) => {
    oldestPageRef.current = value;
  }, []);

  const clearConversationView = useCallback(() => {
    conversationSeqRef.current += 1;
    conversationControllerRef.current?.abort();
    messagesControllerRef.current?.abort();
    olderControllerRef.current?.abort();
    setSelectedIdSafe(null);
    setSelectedConversation(null);
    setConversationLoading(false);
    setConversationError(null);
    setMessages([]);
    setMessagesLoading(false);
    setMessagesError(null);
    setOlderMessagesError(null);
    setMessagesLoadingOlder(false);
    setHasOlderMessages(false);
    setOldestPageSafe(null);
  }, [
    setConversationLoading,
    setMessagesLoading,
    setMessagesLoadingOlder,
    setOldestPageSafe,
    setSelectedIdSafe,
  ]);

  const showConversationUnavailable = useCallback(
    (conversationId: string, epoch: number) => {
      if (epoch !== epochRef.current) return;
      setConversationsSafe((previous) => previous.filter((item) => item.id !== conversationId));
      if (selectedIdRef.current === conversationId) {
        clearConversationView();
        onConversationChangeRef.current?.(null);
      }
      setNotice(OPEN_OPS_STRINGS.unavailableConversation);
      void loadConversationListRef.current?.(1, true, epoch);
    },
    [clearConversationView, setConversationsSafe],
  );

  const selectConversationInternal = useCallback(
    async (conversationId: string, selectOptions?: { epoch?: number; updateUrl?: boolean }) => {
      const epoch = selectOptions?.epoch ?? epochRef.current;
      if (epoch !== epochRef.current) return;

      conversationSeqRef.current += 1;
      const seq = conversationSeqRef.current;
      conversationControllerRef.current?.abort();
      messagesControllerRef.current?.abort();
      olderControllerRef.current?.abort();

      const conversationController = new AbortController();
      const messagesController = new AbortController();
      conversationControllerRef.current = conversationController;
      messagesControllerRef.current = messagesController;

      setSelectedIdSafe(conversationId);
      const known = conversationsRef.current.find((item) => item.id === conversationId);
      setSelectedConversation(known ?? null);
      setConversationLoading(true);
      setConversationError(null);
      setMessagesLoading(true);
      setMessagesError(null);
      setOlderMessagesError(null);
      setMessagesLoadingOlder(false);
      setHasOlderMessages(false);
      setOldestPageSafe(null);
      setMessages([]);
      if (selectOptions?.updateUrl) onConversationChangeRef.current?.(conversationId);

      try {
        let conversation: AssistantConversation;
        try {
          conversation = await openOpsApi.getConversation(conversationId, {
            signal: conversationController.signal,
          });
        } catch (error) {
          if (
            isAbortError(error) ||
            epoch !== epochRef.current ||
            seq !== conversationSeqRef.current
          ) {
            return;
          }

          const code = getOpenOpsErrorCode(error);
          if (code === "ASSISTANT_CONVERSATION_NOT_FOUND" || code === "VALIDATION_ERROR") {
            showConversationUnavailable(conversationId, epoch);
            return;
          }

          setConversationLoading(false);
          setMessagesLoading(false);
          setConversationError(
            getOpenOpsErrorMessage(error, "This conversation could not be loaded. Try again."),
          );
          return;
        }

        if (epoch !== epochRef.current || seq !== conversationSeqRef.current) return;
        setSelectedConversation(conversation);

        try {
          const firstPage = await openOpsApi.listMessages(
            conversationId,
            { page: 1, limit: OPEN_OPS_MESSAGE_PAGE_SIZE },
            { signal: messagesController.signal },
          );
          const totalPages = firstPage.meta.totalPages;
          let latestPage: AssistantMessagePage = firstPage;
          if (totalPages > 1) {
            latestPage = await openOpsApi.listMessages(
              conversationId,
              { page: totalPages, limit: OPEN_OPS_MESSAGE_PAGE_SIZE },
              { signal: messagesController.signal },
            );
          }
          if (epoch !== epochRef.current || seq !== conversationSeqRef.current) return;

          setMessages(sortMessages(latestPage.data));
          setOldestPageSafe(totalPages > 1 ? totalPages : 1);
          setHasOlderMessages(totalPages > 1);
          setConversationLoading(false);
          setMessagesLoading(false);
        } catch (error) {
          if (
            isAbortError(error) ||
            epoch !== epochRef.current ||
            seq !== conversationSeqRef.current
          ) {
            return;
          }

          if (getOpenOpsErrorCode(error) === "ASSISTANT_CONVERSATION_NOT_FOUND") {
            showConversationUnavailable(conversationId, epoch);
            return;
          }

          setConversationLoading(false);
          setMessagesLoading(false);
          setMessagesError(
            getOpenOpsErrorMessage(error, "Messages could not be loaded. Try again."),
          );
        }
      } finally {
        if (epoch === epochRef.current && seq === conversationSeqRef.current) {
          if (conversationControllerRef.current === conversationController) {
            conversationControllerRef.current = null;
          }
          if (messagesControllerRef.current === messagesController) {
            messagesControllerRef.current = null;
          }
        }
      }
    },
    [
      setConversationLoading,
      setMessagesLoading,
      setMessagesLoadingOlder,
      setOldestPageSafe,
      setSelectedIdSafe,
      showConversationUnavailable,
    ],
  );

  const loadConversationList = useCallback(
    async (
      page: number,
      replace: boolean,
      epoch = epochRef.current,
    ): Promise<AssistantConversationPage | null> => {
      if (epoch !== epochRef.current) return null;

      if (!replace) {
        if (listLoadingMoreRef.current) return null;
        const currentMeta = listMetaRef.current;
        if (currentMeta.page >= currentMeta.totalPages) return null;

        listLoadingMoreRef.current = true;
        setListLoadingMore(true);
        setListError(null);
        const epochAtStart = epoch;
        try {
          const result = await openOpsApi.listConversations(
            { page: currentMeta.page + 1, limit: OPEN_OPS_CONVERSATION_PAGE_SIZE },
            { signal: listControllerRef.current?.signal },
          );
          if (epochAtStart !== epochRef.current) return null;
          setConversationsSafe((previous) => {
            const seen = new Set(previous.map((item) => item.id));
            const appended = result.data.filter((item) => !seen.has(item.id));
            return [...previous, ...appended];
          });
          setListMetaSafe(result.meta);
          return result;
        } catch (error) {
          if (isAbortError(error) || epochAtStart !== epochRef.current) return null;
          setListError(
            getOpenOpsErrorMessage(error, "More conversations could not be loaded. Try again."),
          );
          return null;
        } finally {
          if (epochAtStart === epochRef.current) {
            listLoadingMoreRef.current = false;
            setListLoadingMore(false);
          }
        }
      }

      listControllerRef.current?.abort();
      const controller = new AbortController();
      listControllerRef.current = controller;
      setListStatus("loading");
      setListError(null);
      setListLoadingMore(false);
      listLoadingMoreRef.current = false;

      try {
        const result = await openOpsApi.listConversations(
          { page, limit: OPEN_OPS_CONVERSATION_PAGE_SIZE },
          { signal: controller.signal },
        );
        if (epoch !== epochRef.current) return null;
        setConversationsSafe(() => result.data);
        setListMetaSafe(result.meta);
        setListStatus("ready");
        return result;
      } catch (error) {
        if (isAbortError(error) || epoch !== epochRef.current) return null;
        setListError(
          getOpenOpsErrorMessage(error, "Conversations could not be loaded. Try again."),
        );
        setListStatus("error");
        return null;
      } finally {
        if (listControllerRef.current === controller) listControllerRef.current = null;
      }
    },
    [setConversationsSafe, setListMetaSafe, setListStatus],
  );

  useEffect(() => {
    loadConversationListRef.current = loadConversationList;
  }, [loadConversationList]);

  const loadMoreConversations = useCallback(async () => {
    await loadConversationList(listMetaRef.current.page + 1, false, epochRef.current);
  }, [loadConversationList]);

  const retryConversations = useCallback(async () => {
    await loadConversationList(1, true, epochRef.current);
  }, [loadConversationList]);

  const refreshConversations = useCallback(async () => {
    await loadConversationList(1, true, epochRef.current);
  }, [loadConversationList]);

  /* ------------------------------------------------------------------ */
  /* Identity lifecycle: clear all viewer-specific state on any change   */
  /* ------------------------------------------------------------------ */

  const viewerKey = viewer
    ? `${viewer.userId}|${viewer.role}|${viewer.status}|${JSON.stringify(viewer.scope)}`
    : null;

  useEffect(() => {
    viewerRef.current = viewer;
  }, [viewer]);

  useEffect(() => {
    onConversationChangeRef.current = onConversationChange;
  }, [onConversationChange]);

  /* eslint-disable react-hooks/set-state-in-effect -- viewer identity changes must clear all viewer-scoped state before loading the new session */
  useEffect(() => {
    const epoch = epochRef.current + 1;
    epochRef.current = epoch;

    listControllerRef.current?.abort();
    conversationControllerRef.current?.abort();
    messagesControllerRef.current?.abort();
    olderControllerRef.current?.abort();
    listControllerRef.current = null;
    conversationControllerRef.current = null;
    messagesControllerRef.current = null;
    olderControllerRef.current = null;

    listLoadingMoreRef.current = false;
    creatingRef.current = false;
    renamingRef.current = false;
    deletingRef.current = false;
    sendingRef.current = false;
    rateLimitUntilRef.current = null;

    setConversations([]);
    conversationsRef.current = [];
    setListStatus("idle");
    setListError(null);
    setListLoadingMore(false);
    const emptyMeta = { ...DEFAULT_PAGINATION_META };
    setListMeta(emptyMeta);
    listMetaRef.current = emptyMeta;

    clearConversationView();

    setDrafts({});
    draftsRef.current = {};
    setSending(false);
    setPendingTurn(null);
    setSendError(null);
    setRateLimitUntil(null);
    setRateLimitRemaining(0);
    setCreating(false);
    setRenamingId(null);
    setDeletingId(null);
    setActionError(null);
    setNotice(null);

    if (!viewerKey || !viewer || viewer.status !== "ACTIVE") {
      return;
    }

    const isFirstIdentity = previousIdentityRef.current === null;
    const identityChanged =
      previousIdentityRef.current !== null && previousIdentityRef.current !== viewerKey;
    const sameIdentityRerun = previousIdentityRef.current === viewerKey;
    previousIdentityRef.current = viewerKey;

    if (identityChanged) {
      onConversationChangeRef.current?.(null);
    }

    const requestedId =
      (isFirstIdentity || sameIdentityRerun) && selectedIdRef.current === null
        ? initialConversationIdRef.current?.trim() || null
        : null;
    if (requestedId) {
      void selectConversationInternal(requestedId, { epoch, updateUrl: false });
    } else {
      void loadConversationList(1, true, epoch).then((result) => {
        if (!result || epoch !== epochRef.current || selectedIdRef.current !== null) return;
        const first = result.data[0];
        if (first) {
          void selectConversationInternal(first.id, { epoch, updateUrl: true });
        }
      });
    }

    return () => {
      listControllerRef.current?.abort();
      conversationControllerRef.current?.abort();
      messagesControllerRef.current?.abort();
      olderControllerRef.current?.abort();
    };
    // viewerKey captures identity/role/status/scope; the effect runs on change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewerKey]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (rateLimitUntil === null) {
      return;
    }

    const update = () => {
      const remaining = Math.max(0, Math.ceil((rateLimitUntil - Date.now()) / 1000));
      setRateLimitRemaining(remaining);
      if (remaining <= 0) {
        rateLimitUntilRef.current = null;
        setRateLimitUntil(null);
      }
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitUntil]);

  /* ------------------------------------------------------------------ */
  /* Conversation selection and paging                                   */
  /* ------------------------------------------------------------------ */

  const selectConversation = useCallback(
    (conversationId: string) => {
      setActionError(null);
      setNotice(null);
      void selectConversationInternal(conversationId, { updateUrl: true });
    },
    [selectConversationInternal],
  );

  const retryConversation = useCallback(() => {
    const id = selectedIdRef.current;
    if (!id) return;
    void selectConversationInternal(id, { updateUrl: false });
  }, [selectConversationInternal]);

  const loadOlderMessages = useCallback(async () => {
    const conversationId = selectedIdRef.current;
    const currentOldestPage = oldestPageRef.current;
    if (!conversationId || messagesLoadingOlderRef.current) return;
    if (currentOldestPage === null || currentOldestPage <= 1) {
      setHasOlderMessages(false);
      return;
    }

    const epoch = epochRef.current;
    const seq = conversationSeqRef.current;
    const olderController = new AbortController();
    olderControllerRef.current = olderController;
    messagesLoadingOlderRef.current = true;
    setMessagesLoadingOlder(true);
    setOlderMessagesError(null);

    try {
      const targetPage = currentOldestPage - 1;
      const result = await openOpsApi.listMessages(
        conversationId,
        { page: targetPage, limit: OPEN_OPS_MESSAGE_PAGE_SIZE },
        { signal: olderController.signal },
      );
      if (epoch !== epochRef.current || seq !== conversationSeqRef.current) return;
      setMessages((previous) => mergeMessages(result.data, previous));
      setOldestPageSafe(targetPage);
      setHasOlderMessages(targetPage > 1);
    } catch (error) {
      if (isAbortError(error) || epoch !== epochRef.current || seq !== conversationSeqRef.current) {
        return;
      }
      if (getOpenOpsErrorCode(error) === "ASSISTANT_CONVERSATION_NOT_FOUND") {
        showConversationUnavailable(conversationId, epoch);
        return;
      }
      setOlderMessagesError(
        getOpenOpsErrorMessage(error, "Earlier messages could not be loaded. Try again."),
      );
    } finally {
      if (epoch === epochRef.current && seq === conversationSeqRef.current) {
        messagesLoadingOlderRef.current = false;
        setMessagesLoadingOlder(false);
        if (olderControllerRef.current === olderController) {
          olderControllerRef.current = null;
        }
      }
    }
  }, [setMessagesLoadingOlder, setOldestPageSafe, showConversationUnavailable]);

  /* ------------------------------------------------------------------ */
  /* Conversation creation                                               */
  /* ------------------------------------------------------------------ */

  const createConversation = useCallback(async (): Promise<AssistantConversation | null> => {
    const currentViewer = viewerRef.current;
    if (
      !currentViewer ||
      currentViewer.status !== "ACTIVE" ||
      creatingRef.current ||
      sendingRef.current ||
      deletingRef.current
    ) {
      return null;
    }

    creatingRef.current = true;
    setCreating(true);
    setActionError(null);
    setNotice(null);
    const epoch = epochRef.current;

    try {
      const created = await openOpsApi.createConversation({});
      if (epoch !== epochRef.current) return null;

      setConversationsSafe((previous) => upsertConversation(previous, created));
      if (listStatusRef.current !== "ready") {
        void loadConversationListRef.current?.(1, true, epoch);
      }

      conversationSeqRef.current += 1;
      conversationControllerRef.current?.abort();
      messagesControllerRef.current?.abort();
      olderControllerRef.current?.abort();
      setSelectedIdSafe(created.id);
      setSelectedConversation(created);
      setConversationLoading(false);
      setConversationError(null);
      setMessages([]);
      setMessagesLoading(false);
      setMessagesError(null);
      setOlderMessagesError(null);
      setMessagesLoadingOlder(false);
      setHasOlderMessages(false);
      setOldestPageSafe(1);
      setSendError(null);
      onConversationChangeRef.current?.(created.id);
      return created;
    } catch (error) {
      if (epoch !== epochRef.current) return null;
      setActionError(
        getOpenOpsErrorMessage(error, "A new conversation could not be created. Try again."),
      );
      return null;
    } finally {
      if (epoch === epochRef.current) {
        creatingRef.current = false;
        setCreating(false);
      }
    }
  }, [
    loadConversationListRef,
    setConversationLoading,
    setConversationsSafe,
    setMessagesLoading,
    setMessagesLoadingOlder,
    setOldestPageSafe,
    setSelectedIdSafe,
  ]);

  /* ------------------------------------------------------------------ */
  /* Message sending (atomic user/assistant pair)                        */
  /* ------------------------------------------------------------------ */

  const sendMessage = useCallback(
    async (contentOverride?: string): Promise<boolean> => {
      const currentViewer = viewerRef.current;
      if (!currentViewer || currentViewer.status !== "ACTIVE") return false;
      if (sendingRef.current || creatingRef.current || deletingRef.current) return false;
      if (rateLimitUntilRef.current !== null && Date.now() < rateLimitUntilRef.current)
        return false;

      const currentId = selectedIdRef.current;
      const originKey = currentId ?? OPEN_OPS_NEW_CHAT_KEY;
      const raw = contentOverride ?? draftsRef.current[originKey] ?? "";
      const content = raw.trim();
      if (
        content.length < OPEN_OPS_MESSAGE_MIN_LENGTH ||
        content.length > OPEN_OPS_MESSAGE_MAX_LENGTH
      ) {
        return false;
      }
      if (currentId !== null && (conversationLoadingRef.current || messagesLoadingRef.current)) {
        return false;
      }

      const epoch = epochRef.current;
      sendingRef.current = true;
      setSending(true);
      setSendError(null);
      setNotice(null);
      setPendingTurn({ key: originKey, content });

      let conversationId: string | null = currentId;
      let createdInThisSend: string | null = null;

      try {
        if (!conversationId) {
          const created = await openOpsApi.createConversation({});
          if (epoch !== epochRef.current) return false;

          conversationId = created.id;
          createdInThisSend = created.id;
          setConversationsSafe((previous) => upsertConversation(previous, created));
          if (listStatusRef.current !== "ready") {
            void loadConversationListRef.current?.(1, true, epoch);
          }

          if (selectedIdRef.current === null) {
            conversationSeqRef.current += 1;
            conversationControllerRef.current?.abort();
            messagesControllerRef.current?.abort();
            olderControllerRef.current?.abort();
            setSelectedIdSafe(created.id);
            setSelectedConversation(created);
            setConversationLoading(false);
            setConversationError(null);
            setMessages([]);
            setMessagesLoading(false);
            setMessagesError(null);
            setOlderMessagesError(null);
            setMessagesLoadingOlder(false);
            setHasOlderMessages(false);
            setOldestPageSafe(1);
            onConversationChangeRef.current?.(created.id);
            setPendingTurn({ key: created.id, content });
          }
        }

        const result = await openOpsApi.sendMessage(conversationId, { content });
        if (epoch !== epochRef.current) return false;

        setConversationsSafe((previous) => upsertConversation(previous, result.conversation));
        if (selectedIdRef.current === conversationId) {
          setSelectedConversation(result.conversation);
          setMessages((previous) =>
            mergeMessages(previous, [result.userMessage, result.assistantMessage]),
          );
          if (oldestPageRef.current === null) setOldestPageSafe(1);
        }

        setDraftsSafe((previous) => {
          const next = { ...previous };
          delete next[originKey];
          if (conversationId && conversationId !== originKey) delete next[conversationId];
          return next;
        });
        return true;
      } catch (error) {
        if (epoch !== epochRef.current) return false;

        if (createdInThisSend && createdInThisSend !== originKey) {
          setDraftsSafe((previous) => ({
            ...previous,
            [originKey]: "",
            [createdInThisSend as string]: content,
          }));
        }

        const code = getOpenOpsErrorCode(error);
        const errorKey = conversationId ?? originKey;

        if (code === "ASSISTANT_CONVERSATION_NOT_FOUND" && conversationId) {
          setConversationsSafe((previous) => previous.filter((item) => item.id !== conversationId));
          if (selectedIdRef.current === conversationId) {
            clearConversationView();
            setDraftsSafe((previous) => ({
              ...previous,
              [OPEN_OPS_NEW_CHAT_KEY]: content,
              [conversationId as string]: "",
            }));
            onConversationChangeRef.current?.(null);
          }
          setNotice(OPEN_OPS_STRINGS.draftKeptInNewChat);
          void loadConversationListRef.current?.(1, true, epoch);
          return false;
        }

        if (code === "RATE_LIMITED" || code === "AI_RATE_LIMITED") {
          const retryAfter = getOpenOpsRetryAfterSeconds(error) ?? 60;
          const until = Date.now() + retryAfter * 1000;
          rateLimitUntilRef.current = until;
          setRateLimitUntil(until);
          setRateLimitRemaining(retryAfter);
        }

        setSendError({
          key: errorKey,
          message: getOpenOpsErrorMessage(
            error,
            "Open Ops could not answer. Your draft was kept so you can retry.",
          ),
        });
        return false;
      } finally {
        if (epoch === epochRef.current) {
          sendingRef.current = false;
          setSending(false);
          setPendingTurn(null);
        }
      }
    },
    [
      clearConversationView,
      setConversationLoading,
      setConversationsSafe,
      setDraftsSafe,
      setMessagesLoading,
      setMessagesLoadingOlder,
      setOldestPageSafe,
      setSelectedIdSafe,
    ],
  );

  const retrySend = useCallback(async (): Promise<boolean> => sendMessage(), [sendMessage]);

  /* ------------------------------------------------------------------ */
  /* Rename and delete                                                   */
  /* ------------------------------------------------------------------ */

  const renameConversation = useCallback(
    async (conversationId: string, rawTitle: string): Promise<boolean> => {
      const title = rawTitle.trim();
      if (title.length < 1 || title.length > OPEN_OPS_TITLE_MAX_LENGTH || renamingRef.current) {
        setActionError(
          title.length > OPEN_OPS_TITLE_MAX_LENGTH
            ? `Title must be ${OPEN_OPS_TITLE_MAX_LENGTH} characters or fewer.`
            : OPEN_OPS_STRINGS.renameRequired,
        );
        return false;
      }

      renamingRef.current = true;
      setRenamingId(conversationId);
      setActionError(null);
      setNotice(null);
      const epoch = epochRef.current;

      try {
        const updated = await openOpsApi.renameConversation(conversationId, { title });
        if (epoch !== epochRef.current) return false;
        setConversationsSafe((previous) => upsertConversation(previous, updated));
        if (selectedIdRef.current === conversationId) {
          setSelectedConversation(updated);
        }
        setNotice(OPEN_OPS_STRINGS.conversationRenamed);
        return true;
      } catch (error) {
        if (epoch !== epochRef.current) return false;
        const code = getOpenOpsErrorCode(error);
        if (code === "ASSISTANT_CONVERSATION_NOT_FOUND") {
          showConversationUnavailable(conversationId, epoch);
          setActionError(OPEN_OPS_STRINGS.unavailableConversation);
          return false;
        }
        setActionError(
          getOpenOpsErrorMessage(error, "The conversation could not be renamed. Try again."),
        );
        return false;
      } finally {
        if (epoch === epochRef.current) {
          renamingRef.current = false;
          setRenamingId(null);
        }
      }
    },
    [setConversationsSafe, showConversationUnavailable],
  );

  const deleteConversation = useCallback(
    async (conversationId: string): Promise<boolean> => {
      if (deletingRef.current) return false;
      deletingRef.current = true;
      setDeletingId(conversationId);
      setActionError(null);
      setNotice(null);
      const epoch = epochRef.current;

      const removeLocally = () => {
        setConversationsSafe((previous) => previous.filter((item) => item.id !== conversationId));
        setListMetaSafe({
          ...listMetaRef.current,
          total: Math.max(0, listMetaRef.current.total - 1),
          totalPages: Math.max(
            0,
            Math.ceil(Math.max(0, listMetaRef.current.total - 1) / listMetaRef.current.limit),
          ),
        });
      };

      const chooseSurvivor = () => {
        const wasActive = selectedIdRef.current === conversationId;
        if (!wasActive) return;
        const remaining = conversationsRef.current.filter((item) => item.id !== conversationId);
        const next = remaining[0];
        if (next) {
          void selectConversationInternal(next.id, { epoch, updateUrl: true });
        } else {
          clearConversationView();
          onConversationChangeRef.current?.(null);
        }
      };

      try {
        await openOpsApi.deleteConversation(conversationId);
        if (epoch !== epochRef.current) return false;
        removeLocally();
        chooseSurvivor();
        setNotice(OPEN_OPS_STRINGS.conversationDeleted);
        return true;
      } catch (error) {
        if (epoch !== epochRef.current) return false;
        if (getOpenOpsErrorCode(error) === "ASSISTANT_CONVERSATION_NOT_FOUND") {
          removeLocally();
          chooseSurvivor();
          setNotice(OPEN_OPS_STRINGS.unavailableConversation);
          return true;
        }
        setActionError(
          getOpenOpsErrorMessage(error, "The conversation could not be deleted. Try again."),
        );
        return false;
      } finally {
        if (epoch === epochRef.current) {
          deletingRef.current = false;
          setDeletingId(null);
        }
      }
    },
    [clearConversationView, selectConversationInternal, setConversationsSafe, setListMetaSafe],
  );

  const setDraft = useCallback(
    (value: string) => {
      const key = selectedIdRef.current ?? OPEN_OPS_NEW_CHAT_KEY;
      setDraftsSafe((previous) => ({ ...previous, [key]: normalizeDraft(value) }));
    },
    [setDraftsSafe],
  );

  const clearActionError = useCallback(() => setActionError(null), []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const activeConversation = useMemo(() => {
    if (!selectedConversationId) return null;
    const fromList = conversations.find((item) => item.id === selectedConversationId);
    if (fromList) return fromList;
    return selectedConversation?.id === selectedConversationId ? selectedConversation : null;
  }, [conversations, selectedConversation, selectedConversationId]);

  const activeKey = selectedConversationId ?? OPEN_OPS_NEW_CHAT_KEY;
  const draft = drafts[activeKey] ?? "";
  const activeSendError = sendError?.key === activeKey ? sendError.message : null;
  const activePendingTurn = pendingTurn?.key === activeKey ? pendingTurn : null;

  return {
    conversations,
    listStatus,
    listError,
    listMeta,
    listLoadingMore,
    hasMoreConversations: listMeta.page < listMeta.totalPages,
    loadMoreConversations,
    retryConversations,
    refreshConversations,

    selectedConversationId,
    activeConversation,
    activeKey,
    conversationLoading,
    conversationError,
    retryConversation,
    selectConversation,

    messages,
    messagesLoading,
    messagesError,
    olderMessagesError,
    messagesLoadingOlder,
    loadOlderMessages,
    hasOlderMessages,

    draft,
    setDraft,
    sending,
    pendingTurn: activePendingTurn,
    sendError: activeSendError,
    rateLimitRemaining,
    sendMessage,
    retrySend,

    creating,
    createConversation,

    renamingId,
    deletingId,
    actionError,
    clearActionError,
    renameConversation,
    deleteConversation,

    notice,
    dismissNotice,
  };
};
