"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeftIcon } from "@/components/icons";
import { useAuth } from "@/context/AuthContext";
import { connectApi } from "../../api/connect.api";
import {
  ConnectRealtimeUnavailableError,
  useConnectRealtime,
} from "../../realtime/connect-realtime-provider";
import type {
  ChatChannelDetail,
  ChatChannelListItem,
  ChatConversation,
  ChatMessage,
  ConnectPresenceDisplay,
  ConversationUpdatedEvent,
  MessageCreatedEvent,
  ReactionChangedEvent,
  ReadUpdatedEvent,
} from "../../types/connect.types";
import { getConnectErrorMessage } from "../../utils/connect-errors";
import { compareSequence, truncateText } from "../../utils/connect-format";
import { ConnectBanner } from "../ConnectBanner/ConnectBanner";
import { ConversationSidebar } from "../ConversationSidebar/ConversationSidebar";
import { ConversationHeader } from "../ConversationHeader/ConversationHeader";
import { MessageList } from "../MessageList/MessageList";
import { MessageComposer } from "../MessageComposer/MessageComposer";
import { DetailsRail } from "../DetailsRail/DetailsRail";
import { NewMessageDialog } from "../NewMessageDialog/NewMessageDialog";
import { CreateChannelDialog } from "../CreateChannelDialog/CreateChannelDialog";
import { BrowseChannelsDialog } from "../BrowseChannelsDialog/BrowseChannelsDialog";
import { SearchMessagesDialog } from "../SearchMessagesDialog/SearchMessagesDialog";
import { ChannelManagementDialog } from "../ChannelManagementDialog/ChannelManagementDialog";
import { CONNECT_FOCUS_RING, ConnectButton } from "../ConnectPrimitives/ConnectPrimitives";
import type { PendingMessage } from "../MessageItem/MessageItem";

const MESSAGE_PREVIEW_LENGTH = 200;
const INITIAL_MESSAGE_PAGE = 50;
const CATCH_UP_PAGE = 100;
const CATCH_UP_MAX_PAGES = 3;

const sortBySequence = (messages: ChatMessage[]): ChatMessage[] =>
  [...messages].sort((left, right) => compareSequence(left.sequence, right.sequence));

const mergeMessages = (current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] => {
  const byId = new Map<string, ChatMessage>();

  for (const message of current) byId.set(message.id, message);

  for (const message of incoming) {
    if (byId.has(message.id)) {
      // Refresh reactions for a message we already rendered.
      byId.set(message.id, message);
      continue;
    }
    byId.set(message.id, message);
  }

  return sortBySequence([...byId.values()]);
};

const createClientMessageId = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `connect-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const resolvePeer = (conversation: ChatConversation | null, viewerId: string) =>
  conversation?.participants.find((participant) => participant.user.id !== viewerId) ?? null;

/**
 * CONNECT-F1 workspace.
 *
 * The component owns conversation state, message paging and optimistic sends.
 * Real-time transport is provided by the shell-level provider; this component
 * only registers listeners and re-subscribes. Every mutation is authorized by
 * the backend; nothing here grants access the API would refuse.
 */
export const ConnectWorkspace: React.FC = () => {
  const { viewer, profile } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const realtime = useConnectRealtime();

  const {
    connectionState,
    isOnline,
    subscribe: subscribeRoom,
    unsubscribe: unsubscribeRoom,
    sendMessage: sendMessageLive,
    markRead: markReadLive,
    startTyping,
    stopTyping,
    statusFor,
    typingUserIds,
    on: onServerEvent,
  } = realtime;

  const viewerId = viewer?.userId ?? "";
  const requestedConversationId = searchParams.get("conversation");

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [discoverableChannels, setDiscoverableChannels] = useState<ChatChannelListItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(requestedConversationId);
  const [channelPreview, setChannelPreview] = useState<ChatChannelListItem | null>(null);
  const [conversation, setConversation] = useState<ChatConversation | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageLoading, setMessageLoading] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [olderCursor, setOlderCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const [pending, setPending] = useState<PendingMessage[]>([]);
  const [composerValue, setComposerValue] = useState("");
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [notice, setNotice] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [aiFocusToken, setAiFocusToken] = useState(0);

  const [newMessageOpen, setNewMessageOpen] = useState(false);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchConversationId, setSearchConversationId] = useState<string | null>(null);
  const [managementOpen, setManagementOpen] = useState(false);
  const [channelDetail, setChannelDetail] = useState<ChatChannelDetail | null>(null);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [browseError, setBrowseError] = useState<string | null>(null);

  const [documentVisible, setDocumentVisible] = useState(true);

  const selectedIdRef = useRef<string | null>(requestedConversationId);
  const conversationsRef = useRef<ChatConversation[]>([]);
  const discoverableRef = useRef<ChatChannelListItem[]>([]);
  const previewRef = useRef<ChatChannelListItem | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  const conversationRef = useRef<ChatConversation | null>(null);
  const documentVisibleRef = useRef(true);
  const lastUrlParamRef = useRef<string | null | undefined>(undefined);
  const lastMarkedRef = useRef<{ conversationId: string; sequence: string } | null>(null);
  const refreshTimerRef = useRef<number | null>(null);
  const previousConnectionRef = useRef(connectionState);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    discoverableRef.current = discoverableChannels;
  }, [discoverableChannels]);

  useEffect(() => {
    conversationRef.current = conversation;
  }, [conversation]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    documentVisibleRef.current = documentVisible;
  }, [documentVisible]);

  useEffect(() => {
    const update = (): void => setDocumentVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  /* ------------------------------------------------------------------ */
  /* Conversation directory                                             */
  /* ------------------------------------------------------------------ */

  const refreshLists = useCallback(async (signal?: AbortSignal): Promise<void> => {
    setListLoading(true);
    setListError(null);

    try {
      const [conversationPage, channelPage] = await Promise.all([
        connectApi.listConversations({ page: 1, limit: 50 }, { signal }),
        connectApi.listChannels({ page: 1, limit: 100 }, { signal }),
      ]);
      setConversations(conversationPage.data);
      setDiscoverableChannels(channelPage.data);
    } catch (error) {
      if (signal?.aborted) return;
      setListError(getConnectErrorMessage(error, "Connect could not be loaded."));
    } finally {
      if (!signal?.aborted) setListLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refreshLists(controller.signal);
    return () => controller.abort();
  }, [refreshLists]);

  const scheduleListRefresh = useCallback((): void => {
    if (refreshTimerRef.current !== null) return;
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      void refreshLists();
    }, 400);
  }, [refreshLists]);

  useEffect(
    () => () => {
      if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
    },
    [],
  );

  /* ------------------------------------------------------------------ */
  /* Message loading                                                    */
  /* ------------------------------------------------------------------ */

  const fetchMessages = useCallback(
    async (conversationId: string, signal?: AbortSignal): Promise<void> => {
      setMessageLoading(true);
      setMessageError(null);

      try {
        const page = await connectApi.listMessages(
          conversationId,
          { limit: INITIAL_MESSAGE_PAGE },
          { signal },
        );

        if (signal?.aborted) return;
        setMessages((previous) => mergeMessages(previous, page.data));
        setHasMore(page.meta.hasMore);
        setOlderCursor(page.meta.nextOlderCursor);
      } catch (error) {
        if (signal?.aborted) return;
        setMessageError(getConnectErrorMessage(error, "Messages could not be loaded."));
      } finally {
        if (!signal?.aborted) setMessageLoading(false);
      }
    },
    [],
  );

  const loadOlderMessages = useCallback(async (): Promise<void> => {
    if (!conversation || !olderCursor || loadingOlder) return;

    setLoadingOlder(true);
    setMessageError(null);

    try {
      const page = await connectApi.listMessages(conversation.id, {
        before: olderCursor,
        limit: INITIAL_MESSAGE_PAGE,
      });
      setMessages((previous) => mergeMessages(previous, page.data));
      setHasMore(page.meta.hasMore);
      setOlderCursor(page.meta.nextOlderCursor);
    } catch (error) {
      setMessageError(getConnectErrorMessage(error, "Earlier messages could not be loaded."));
    } finally {
      setLoadingOlder(false);
    }
  }, [conversation, loadingOlder, olderCursor]);

  const catchUpMessages = useCallback(async (conversationId: string): Promise<void> => {
    const current = messagesRef.current;
    const after = current[current.length - 1]?.sequence;
    if (!after) return;

    let cursor: string | null = after;

    for (let pageIndex = 0; pageIndex < CATCH_UP_MAX_PAGES && cursor; pageIndex += 1) {
      const page = await connectApi.listMessages(conversationId, {
        after: cursor,
        limit: CATCH_UP_PAGE,
      });

      if (page.data.length > 0) {
        setMessages((previous) => mergeMessages(previous, page.data));
      }

      if (!page.meta.nextNewerCursor || page.data.length === 0) break;
      cursor = page.meta.nextNewerCursor;
    }
  }, []);

  /* ------------------------------------------------------------------ */
  /* Selection                                                          */
  /* ------------------------------------------------------------------ */

  const resetConversationState = useCallback((): void => {
    previewRef.current = null;
    setChannelPreview(null);
    setSelectedId(null);
    setConversation(null);
    setMessages([]);
    setPending([]);
    setDetailError(null);
    setMessageError(null);
    setDetailsOpen(false);
    setChannelDetail(null);
  }, []);

  const selectConversationById = useCallback(
    (conversationId: string): void => {
      previewRef.current = null;
      setChannelPreview(null);
      setSelectedId(conversationId);
      setConversation(null);
      setMessages([]);
      setPending([]);
      setMessageError(null);
      setDetailError(null);
      setHasMore(false);
      setOlderCursor(null);
      setDetailsOpen(false);
      setChannelDetail(null);
      router.replace(`/connect?conversation=${conversationId}`, { scroll: false });
    },
    [router],
  );

  const clearSelection = useCallback((): void => {
    resetConversationState();
    router.replace("/connect", { scroll: false });
  }, [resetConversationState, router]);

  const selectChannelPreview = useCallback(
    (channel: ChatChannelListItem): void => {
      previewRef.current = channel;
      setChannelPreview(channel);
      setSelectedId(channel.id);
      setConversation(null);
      setMessages([]);
      setPending([]);
      setDetailError(null);
      setMessageError(null);
      setHasMore(false);
      setOlderCursor(null);
      setDetailsOpen(false);
      setChannelDetail(null);
      router.replace(`/connect?conversation=${channel.id}`, { scroll: false });
    },
    [router],
  );

  useEffect(() => {
    const param = requestedConversationId;

    // First run: `selectedId` was initialized from the same URL, and its own
    // load effect handles the deep link. Only later URL changes drive selection.
    if (lastUrlParamRef.current === undefined) {
      lastUrlParamRef.current = param;
      return;
    }

    if (param === lastUrlParamRef.current) return;
    lastUrlParamRef.current = param;

    if (!param) {
      if (selectedIdRef.current !== null) {
        resetConversationState();
      }
      return;
    }

    if (param === selectedIdRef.current) return;
    selectConversationById(param);
  }, [requestedConversationId, resetConversationState, selectConversationById]);

  useEffect(() => {
    if (!selectedId) {
      setConversation(null);
      setDetailLoading(false);
      setDetailError(null);
      return undefined;
    }

    if (previewRef.current?.id === selectedId) {
      setConversation(null);
      setDetailLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setDetailLoading(true);
    setDetailError(null);
    setConversation(null);
    setMessages([]);
    setMessageError(null);

    connectApi
      .getConversation(selectedId, { signal: controller.signal })
      .then((loaded) => {
        if (controller.signal.aborted) return;
        setConversation(loaded);
        setConversations((previous) => {
          if (previous.some((item) => item.id === loaded.id)) {
            return previous.map((item) => (item.id === loaded.id ? loaded : item));
          }
          return [loaded, ...previous];
        });
        void fetchMessages(loaded.id, controller.signal);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const preview = discoverableRef.current.find((channel) => channel.id === selectedId);

        if (preview) {
          previewRef.current = preview;
          setChannelPreview(preview);
          setDetailError(null);
          return;
        }

        setDetailError(getConnectErrorMessage(error, "This conversation could not be opened."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });

    return () => controller.abort();
  }, [fetchMessages, reloadToken, selectedId]);

  /* ------------------------------------------------------------------ */
  /* Read positions                                                     */
  /* ------------------------------------------------------------------ */

  const markConversationRead = useCallback(
    async (conversationId: string, sequence: string): Promise<void> => {
      try {
        let result;

        try {
          result = await markReadLive(conversationId, sequence);
        } catch (error) {
          if (!(error instanceof ConnectRealtimeUnavailableError)) throw error;
          result = await connectApi.markRead(conversationId, sequence);
        }

        setConversation((previous) =>
          previous && previous.id === conversationId
            ? {
                ...previous,
                lastReadSequence: result.lastReadSequence,
                unreadCount: result.unreadCount,
              }
            : previous,
        );

        setConversations((previous) =>
          previous.map((item) =>
            item.id === conversationId
              ? {
                  ...item,
                  lastReadSequence: result.lastReadSequence,
                  unreadCount: result.unreadCount,
                }
              : item,
          ),
        );
      } catch {
        // Read position is best-effort here; the next REST load reconciles it.
      }
    },
    [markReadLive],
  );

  const latestSequence = messages.length > 0 ? messages[messages.length - 1].sequence : null;

  useEffect(() => {
    if (!conversation || !latestSequence || !documentVisible) return;
    if (compareSequence(latestSequence, conversation.lastReadSequence) <= 0) return;

    const lastMarked = lastMarkedRef.current;
    if (
      lastMarked &&
      lastMarked.conversationId === conversation.id &&
      compareSequence(latestSequence, lastMarked.sequence) <= 0
    ) {
      return;
    }

    lastMarkedRef.current = { conversationId: conversation.id, sequence: latestSequence };
    void markConversationRead(conversation.id, latestSequence);
  }, [conversation, documentVisible, latestSequence, markConversationRead]);

  /* ------------------------------------------------------------------ */
  /* Room subscription                                                  */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (!conversation) return undefined;

    void subscribeRoom(conversation.id);
    return () => unsubscribeRoom(conversation.id);
  }, [conversation, subscribeRoom, unsubscribeRoom]);

  /* ------------------------------------------------------------------ */
  /* Real-time events                                                   */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    const unsubscribeMessage = onServerEvent("message:created", (payload) => {
      const event = payload as MessageCreatedEvent;
      const active = selectedIdRef.current === event.conversationId;
      const visible = documentVisibleRef.current;

      if (active) {
        setMessages((previous) => mergeMessages(previous, [event.message]));
        setPending((previous) =>
          previous.filter((item) => item.clientMessageId !== event.message.clientMessageId),
        );
      }

      setConversations((previous) => {
        const index = previous.findIndex((item) => item.id === event.conversationId);

        if (index === -1) {
          scheduleListRefresh();
          return previous;
        }

        const target = previous[index];
        const shouldCountUnread = !(active && visible);
        const updated: ChatConversation = {
          ...target,
          lastMessage: {
            id: event.message.id,
            sequence: event.message.sequence,
            preview: truncateText(event.message.body, MESSAGE_PREVIEW_LENGTH),
            author: event.message.author,
            createdAt: event.message.createdAt,
          },
          lastMessageAt: event.message.createdAt,
          sequenceCounter: event.message.sequence,
          unreadCount: shouldCountUnread ? target.unreadCount + 1 : 0,
        };

        const rest = previous.filter((item) => item.id !== event.conversationId);
        return [updated, ...rest];
      });
    });

    const unsubscribeRead = onServerEvent("read:updated", (payload) => {
      const event = payload as ReadUpdatedEvent;
      if (event.conversationId !== selectedIdRef.current) return;
      if (event.userId !== viewerId) return;

      setConversation((previous) =>
        previous && previous.id === event.conversationId
          ? {
              ...previous,
              lastReadSequence: event.lastReadSequence,
              unreadCount:
                compareSequence(event.lastReadSequence, previous.sequenceCounter) >= 0
                  ? 0
                  : previous.unreadCount,
            }
          : previous,
      );

      setConversations((previous) =>
        previous.map((item) =>
          item.id === event.conversationId
            ? {
                ...item,
                lastReadSequence: event.lastReadSequence,
                unreadCount:
                  compareSequence(event.lastReadSequence, item.sequenceCounter) >= 0
                    ? 0
                    : item.unreadCount,
              }
            : item,
        ),
      );
    });

    const unsubscribeReaction = onServerEvent("reaction:changed", (payload) => {
      const event = payload as ReactionChangedEvent;
      if (event.conversationId !== selectedIdRef.current) return;

      setMessages((previous) =>
        previous.map((message) => {
          if (message.id !== event.messageId) return message;

          const reactions = event.reactions.map((reaction) => {
            const existing = message.reactions.find((item) => item.emoji === reaction.emoji);
            const reactedByViewer =
              event.actorId === viewerId
                ? event.action === "ADDED"
                : Boolean(existing?.reactedByViewer);

            return {
              emoji: reaction.emoji,
              count: reaction.count,
              reactedByViewer,
            };
          });

          return { ...message, reactions };
        }),
      );
    });

    const unsubscribeConversation = onServerEvent("conversation:updated", (payload) => {
      const event = payload as ConversationUpdatedEvent;

      if (event.available === false) {
        setConversations((previous) => previous.filter((item) => item.id !== event.conversationId));
        setDiscoverableChannels((previous) =>
          previous.filter((item) => item.id !== event.conversationId),
        );

        if (selectedIdRef.current === event.conversationId) {
          setConversation(null);
          setMessages([]);
          setPending([]);
          setMessageError(null);
          setDetailError("This conversation is no longer available to your account.");
          setNotice("This conversation is no longer available to your account.");
        }
        return;
      }

      if (event.title) {
        setConversation((previous) =>
          previous && previous.id === event.conversationId
            ? {
                ...previous,
                title: event.title ?? previous.title,
                channel: previous.channel
                  ? { ...previous.channel, name: event.title ?? previous.channel.name }
                  : previous.channel,
              }
            : previous,
        );

        setConversations((previous) =>
          previous.map((item) =>
            item.id === event.conversationId
              ? {
                  ...item,
                  title: event.title ?? item.title,
                  channel: item.channel
                    ? { ...item.channel, name: event.title ?? item.channel.name }
                    : item.channel,
                }
              : item,
          ),
        );
      }
    });

    return () => {
      unsubscribeMessage();
      unsubscribeRead();
      unsubscribeReaction();
      unsubscribeConversation();
    };
  }, [clearSelection, onServerEvent, scheduleListRefresh, viewerId]);

  /* Reconnect reconciliation: refresh authoritative unread counts and fill in
     any message that arrived while the socket was down. */
  useEffect(() => {
    const previous = previousConnectionRef.current;
    previousConnectionRef.current = connectionState;

    if (connectionState !== "ONLINE" || previous === "ONLINE") return;

    void refreshLists();
    if (selectedIdRef.current && conversationRef.current) {
      void catchUpMessages(conversationRef.current.id);
    }
  }, [catchUpMessages, connectionState, refreshLists]);

  /* ------------------------------------------------------------------ */
  /* Sending and reactions                                              */
  /* ------------------------------------------------------------------ */

  const deliverMessage = useCallback(
    async (conversationId: string, body: string, clientMessageId: string) => {
      try {
        return await sendMessageLive(conversationId, { body, clientMessageId });
      } catch (error) {
        if (error instanceof ConnectRealtimeUnavailableError) {
          return connectApi.sendMessage(conversationId, { body, clientMessageId });
        }
        throw error;
      }
    },
    [sendMessageLive],
  );

  const sendMessage = useCallback(async (): Promise<void> => {
    const body = composerValue.trim();
    if (!conversation || !body || sending) return;

    const clientMessageId = createClientMessageId();
    const optimistic: PendingMessage = {
      clientMessageId,
      body,
      authorName: profile?.name?.trim() || "You",
      createdAt: new Date().toISOString(),
      status: "SENDING",
    };

    setPending((previous) => [...previous, optimistic]);
    setComposerValue("");
    setSending(true);
    setActionError(null);

    try {
      const result = await deliverMessage(conversation.id, body, clientMessageId);
      setMessages((previous) => mergeMessages(previous, [result.message]));
      setPending((previous) => previous.filter((item) => item.clientMessageId !== clientMessageId));
    } catch (error) {
      setPending((previous) =>
        previous.map((item) =>
          item.clientMessageId === clientMessageId
            ? {
                ...item,
                status: "FAILED",
                errorMessage: getConnectErrorMessage(error, "This message was not sent."),
              }
            : item,
        ),
      );
    } finally {
      setSending(false);
    }
  }, [composerValue, conversation, deliverMessage, profile?.name, sending]);

  const retryPending = useCallback(
    async (clientMessageId: string): Promise<void> => {
      const target = pending.find((item) => item.clientMessageId === clientMessageId);
      if (!target || !conversation) return;

      setPending((previous) =>
        previous.map((item) =>
          item.clientMessageId === clientMessageId
            ? { ...item, status: "SENDING", errorMessage: undefined }
            : item,
        ),
      );

      try {
        const result = await deliverMessage(conversation.id, target.body, clientMessageId);
        setMessages((previous) => mergeMessages(previous, [result.message]));
        setPending((previous) =>
          previous.filter((item) => item.clientMessageId !== clientMessageId),
        );
      } catch (error) {
        setPending((previous) =>
          previous.map((item) =>
            item.clientMessageId === clientMessageId
              ? {
                  ...item,
                  status: "FAILED",
                  errorMessage: getConnectErrorMessage(error, "This message was not sent."),
                }
              : item,
          ),
        );
      }
    },
    [conversation, deliverMessage, pending],
  );

  const toggleReaction = useCallback(
    async (message: ChatMessage, emoji: string, reactedByViewer: boolean): Promise<void> => {
      if (!conversation) return;
      setActionError(null);

      try {
        const response = reactedByViewer
          ? await connectApi.removeReaction(conversation.id, message.id, emoji)
          : await connectApi.addReaction(conversation.id, message.id, emoji);

        setMessages((previous) =>
          previous.map((item) =>
            item.id === message.id ? { ...item, reactions: response.reactions } : item,
          ),
        );
      } catch (error) {
        setActionError(getConnectErrorMessage(error, "The reaction could not be updated."));
      }
    },
    [conversation],
  );

  /* ------------------------------------------------------------------ */
  /* Channel actions                                                    */
  /* ------------------------------------------------------------------ */

  const joinChannel = useCallback(
    async (channel: ChatChannelListItem): Promise<void> => {
      if (joiningId) return;
      setJoiningId(channel.id);
      setBrowseError(null);
      setDetailError(null);

      try {
        await connectApi.joinChannel(channel.id);
        previewRef.current = null;
        setChannelPreview(null);
        setReloadToken((previous) => previous + 1);
        setNotice(`You joined #${channel.name}.`);
        await refreshLists();
        selectConversationById(channel.id);
      } catch (error) {
        const message = getConnectErrorMessage(error, "The channel could not be joined.");
        if (browseOpen) setBrowseError(message);
        else setDetailError(message);
      } finally {
        setJoiningId(null);
      }
    },
    [browseOpen, joiningId, refreshLists, selectConversationById],
  );

  const openChannelManagement = useCallback(async (): Promise<void> => {
    if (!conversation) return;
    setActionError(null);

    try {
      const detail = await connectApi.getChannel(conversation.id);
      setChannelDetail(detail);
      setManagementOpen(true);
    } catch (error) {
      setActionError(getConnectErrorMessage(error, "Channel details could not be loaded."));
    }
  }, [conversation]);

  const applyChannelDetail = useCallback(
    (detail: ChatChannelDetail): void => {
      setChannelDetail(detail);

      setConversation((previous) =>
        previous && previous.id === detail.id
          ? {
              ...previous,
              title: detail.name,
              participants: detail.participants,
              channel: previous.channel
                ? {
                    ...previous.channel,
                    name: detail.name,
                    description: detail.description,
                    owner: detail.owner,
                    viewerRole: detail.viewerRole,
                  }
                : previous.channel,
            }
          : previous,
      );

      setConversations((previous) =>
        previous.map((item) =>
          item.id === detail.id
            ? {
                ...item,
                title: detail.name,
                participants: detail.participants,
                channel: item.channel
                  ? {
                      ...item.channel,
                      name: detail.name,
                      description: detail.description,
                      owner: detail.owner,
                      viewerRole: detail.viewerRole,
                    }
                  : item.channel,
              }
            : item,
        ),
      );

      void refreshLists();
    },
    [refreshLists],
  );

  const handleChannelLeft = useCallback(
    (conversationId: string): void => {
      setConversations((previous) => previous.filter((item) => item.id !== conversationId));
      if (selectedIdRef.current === conversationId) clearSelection();
      setNotice("You left the channel.");
      void refreshLists();
    },
    [clearSelection, refreshLists],
  );

  const handleChannelCreated = useCallback(
    (detail: ChatChannelDetail): void => {
      void refreshLists();

      if (detail.viewerRole === null) {
        previewRef.current = null;
        setChannelPreview(null);
        setSelectedId(null);
        setConversation(null);
        setMessages([]);
        setNotice(
          `#${detail.name} was created. ${detail.owner.name} is its operational owner. You are not a participant, so you cannot read its messages.`,
        );
        router.replace("/connect", { scroll: false });
        return;
      }

      setNotice(`#${detail.name} created.`);
      selectConversationById(detail.id);
    },
    [refreshLists, router, selectConversationById],
  );

  const handleDirectStarted = useCallback(
    (conversationId: string): void => {
      void refreshLists();
      selectConversationById(conversationId);
    },
    [refreshLists, selectConversationById],
  );

  /* ------------------------------------------------------------------ */
  /* Derived presentation                                               */
  /* ------------------------------------------------------------------ */

  const peer = resolvePeer(conversation, viewerId);
  const peerPresence: ConnectPresenceDisplay = peer ? statusFor(peer.user.id) : "UNKNOWN";

  const typingNames = useMemo(() => {
    if (!conversation) return [];
    return typingUserIds(conversation.id)
      .filter((userId) => userId !== viewerId)
      .map(
        (userId) =>
          conversation.participants.find((participant) => participant.user.id === userId)?.user
            .name,
      )
      .filter((name): name is string => Boolean(name));
  }, [conversation, typingUserIds, viewerId]);

  const isChannel = Boolean(conversation?.channel || channelPreview);

  const openInbox = useCallback((): void => {
    const unread = conversations.find((item) => item.unreadCount > 0);
    const first = unread ?? conversations[0];

    if (first) {
      selectConversationById(first.id);
      return;
    }

    setNewMessageOpen(true);
  }, [conversations, selectConversationById]);

  const openAiAssist = useCallback((): void => {
    if (!conversation) return;
    setAiFocusToken((previous) => previous + 1);
    setDetailsOpen(true);
  }, [conversation]);

  const retryConversation = useCallback((): void => {
    setReloadToken((previous) => previous + 1);
  }, []);

  const previewCanJoin = channelPreview?.canJoin ?? false;

  return (
    <div className="flex h-[calc(100dvh-6rem)] min-h-0 min-w-0 flex-col gap-3 lg:h-[calc(100dvh-5.625rem)]">
      <ConnectBanner
        onCreateChannel={() => setCreateChannelOpen(true)}
        onNewMessage={() => setNewMessageOpen(true)}
        onAiAssist={openAiAssist}
        aiAssistEnabled={Boolean(conversation)}
      />

      {notice && (
        <div
          role="status"
          className="flex shrink-0 items-start justify-between gap-3 rounded-[10px] border border-line bg-subtle px-3 py-2 text-[12px] text-ink-secondary"
        >
          <p className="min-w-0">{notice}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className={[
              "shrink-0 text-[11px] font-semibold text-ink hover:underline",
              CONNECT_FOCUS_RING,
            ].join(" ")}
          >
            Dismiss
          </button>
        </div>
      )}

      <div
        className={[
          "grid min-h-0 flex-1 gap-3 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_340px]",
        ].join(" ")}
      >
        <ConversationSidebar
          viewerId={viewerId}
          conversations={conversations}
          channels={discoverableChannels}
          selectedId={selectedId}
          loading={listLoading}
          error={listError}
          presenceFor={statusFor}
          onSelectConversation={selectConversationById}
          onSelectChannelPreview={selectChannelPreview}
          onNewMessage={() => setNewMessageOpen(true)}
          onCreateChannel={() => setCreateChannelOpen(true)}
          onBrowseChannels={() => {
            setBrowseError(null);
            setBrowseOpen(true);
          }}
          onOpenSearch={() => {
            setSearchConversationId(null);
            setSearchOpen(true);
          }}
          onOpenInbox={openInbox}
          onRetry={() => void refreshLists()}
          className={selectedId ? "hidden lg:flex" : "flex"}
        />

        <section
          className={[
            "min-h-0 min-w-0 flex-col overflow-hidden rounded-[14px] border border-line bg-elevated",
            selectedId ? "flex" : "hidden lg:flex",
          ].join(" ")}
        >
          {selectedId && (
            <div className="flex shrink-0 items-center border-b border-line px-2 py-1.5 lg:hidden">
              <button
                type="button"
                onClick={clearSelection}
                className={[
                  "inline-flex h-8 items-center gap-1 rounded-md px-1.5 text-[12px] font-medium text-ink-secondary hover:bg-hover hover:text-ink",
                  CONNECT_FOCUS_RING,
                ].join(" ")}
              >
                <ChevronLeftIcon size={15} />
                Conversations
              </button>
            </div>
          )}

          <ConversationHeader
            conversation={conversation}
            channelPreview={channelPreview}
            viewerId={viewerId}
            peerPresence={peerPresence}
            onOpenSearch={() => {
              setSearchConversationId(selectedId);
              setSearchOpen(true);
            }}
            onOpenDetails={() => setDetailsOpen(true)}
            onReload={retryConversation}
            onOpenChannelManagement={() => void openChannelManagement()}
            onOpenBrowseChannels={() => {
              setBrowseError(null);
              setBrowseOpen(true);
            }}
          />

          {!selectedId ? (
            <div className="flex min-h-0 flex-1 items-center justify-center px-6 py-10 text-center">
              <div className="max-w-sm">
                <h2 className="text-base font-semibold text-ink">Select a conversation</h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Choose a channel or direct message on the left, or start something new.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <ConnectButton
                    variant="primary"
                    size="sm"
                    onClick={() => setNewMessageOpen(true)}
                  >
                    New direct message
                  </ConnectButton>
                  <ConnectButton
                    variant="secondary"
                    size="sm"
                    onClick={() => setCreateChannelOpen(true)}
                  >
                    Create channel
                  </ConnectButton>
                </div>
              </div>
            </div>
          ) : channelPreview && !conversation ? (
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6 py-8">
              <div className="w-full max-w-md rounded-[12px] border border-line bg-subtle/50 p-4 text-center">
                <h2 className="text-base font-semibold text-ink">Join #{channelPreview.name}?</h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {channelPreview.participantCount} member
                  {channelPreview.participantCount === 1 ? "" : "s"} · {channelPreview.owner.name}{" "}
                  owns this channel.
                </p>
                {channelPreview.description && (
                  <p className="mt-2 text-xs text-ink-secondary">{channelPreview.description}</p>
                )}
                {previewCanJoin ? (
                  <ConnectButton
                    variant="primary"
                    className="mt-4"
                    disabled={joiningId !== null}
                    onClick={() => void joinChannel(channelPreview)}
                  >
                    {joiningId === channelPreview.id ? "Joining…" : "Join channel"}
                  </ConnectButton>
                ) : (
                  <p className="mt-3 text-xs text-ink-muted">
                    Your account is not permitted to join this channel. Ask a channel admin for an
                    invitation.
                  </p>
                )}
                {detailError && (
                  <p role="alert" className="mt-3 text-xs text-[var(--destructive)]">
                    {detailError}
                  </p>
                )}
              </div>
            </div>
          ) : detailLoading && !conversation ? (
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <p className="text-xs text-ink-muted">Loading conversation…</p>
            </div>
          ) : detailError && !conversation ? (
            <div className="flex min-h-0 flex-1 items-center justify-center px-6 py-10 text-center">
              <div className="max-w-sm">
                <h2 className="text-base font-semibold text-ink">Conversation unavailable</h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">{detailError}</p>
                <div className="mt-4 flex justify-center gap-2">
                  <ConnectButton variant="secondary" size="sm" onClick={retryConversation}>
                    Retry
                  </ConnectButton>
                  <ConnectButton variant="ghost" size="sm" onClick={clearSelection}>
                    Back
                  </ConnectButton>
                </div>
              </div>
            </div>
          ) : conversation ? (
            <>
              <MessageList
                messages={messages}
                pending={pending}
                viewerId={viewerId}
                loading={messageLoading}
                loadingOlder={loadingOlder}
                hasMore={hasMore}
                error={messageError}
                typingNames={typingNames}
                emptyTitle={isChannel ? "No messages yet" : "No messages yet"}
                emptyMessage={
                  isChannel
                    ? `Start the conversation in #${conversation.title}.`
                    : `Send the first message to ${conversation.title}.`
                }
                online={isOnline}
                onLoadOlder={() => void loadOlderMessages()}
                onRetryLoad={() => setReloadToken((previous) => previous + 1)}
                onToggleReaction={(message, emoji, reactedByViewer) =>
                  void toggleReaction(message, emoji, reactedByViewer)
                }
                onRetryPending={(clientMessageId) => void retryPending(clientMessageId)}
                reactionsDisabled={false}
              />

              {actionError && (
                <p
                  role="alert"
                  className="border-t border-line bg-brand-soft px-3 py-2 text-[11px] text-[var(--destructive)]"
                >
                  {actionError}
                </p>
              )}

              <MessageComposer
                value={composerValue}
                onChange={setComposerValue}
                onSend={() => void sendMessage()}
                onTypingStart={() => startTyping(conversation.id)}
                onTypingStop={() => stopTyping(conversation.id)}
                disabled={false}
                placeholder={
                  isChannel ? `Message #${conversation.title}…` : `Message ${conversation.title}…`
                }
                sending={sending}
              />
            </>
          ) : (
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <p className="text-xs text-ink-muted">Preparing conversation…</p>
            </div>
          )}

          {connectionState !== "ONLINE" && selectedId && (
            <p className="shrink-0 border-t border-line bg-subtle px-3 py-1 text-[10px] text-ink-muted">
              {connectionState === "RECONNECTING" || connectionState === "CONNECTING"
                ? "Reconnecting live updates…"
                : "Live updates are offline. Sending still works through the API."}
            </p>
          )}
        </section>

        {detailsOpen && (
          <div className="fixed inset-0 z-50 xl:hidden">
            <div
              role="presentation"
              onClick={() => setDetailsOpen(false)}
              className="absolute inset-0 bg-neutral-950/60"
            />
            <div className="absolute inset-y-0 end-0 flex w-[min(370px,92vw)] flex-col p-2">
              <div className="mb-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setDetailsOpen(false)}
                  className={[
                    "rounded-md bg-elevated px-2 py-1 text-[11px] font-semibold text-ink",
                    CONNECT_FOCUS_RING,
                  ].join(" ")}
                >
                  Close
                </button>
              </div>
              <DetailsRail
                conversation={conversation}
                channelPreview={channelPreview}
                viewerId={viewerId}
                presenceFor={statusFor}
                onManageChannel={() => void openChannelManagement()}
                aiFocusToken={aiFocusToken}
                className="min-h-0 flex-1"
              />
            </div>
          </div>
        )}

        <DetailsRail
          conversation={conversation}
          channelPreview={channelPreview}
          viewerId={viewerId}
          presenceFor={statusFor}
          onManageChannel={() => void openChannelManagement()}
          aiFocusToken={aiFocusToken}
          className="hidden xl:flex"
        />
      </div>

      <NewMessageDialog
        open={newMessageOpen}
        onClose={() => setNewMessageOpen(false)}
        onStarted={handleDirectStarted}
      />

      <CreateChannelDialog
        open={createChannelOpen}
        role={viewer?.role ?? "MEMBER"}
        onClose={() => setCreateChannelOpen(false)}
        onCreated={handleChannelCreated}
      />

      <BrowseChannelsDialog
        open={browseOpen}
        channels={[
          ...discoverableChannels,
          ...conversations
            .filter((item) => item.channel)
            .map((item) => {
              const known = discoverableChannels.find((channel) => channel.id === item.id);
              if (known) return known;
              const channel = item.channel;
              return {
                id: item.id,
                name: channel?.name ?? item.title,
                description: channel?.description ?? null,
                visibility: channel?.visibility ?? "PRIVATE",
                team: channel?.team ?? null,
                owner: channel?.owner ??
                  item.participants[0]?.user ?? {
                    id: "",
                    name: "Unknown",
                    role: "MEMBER" as const,
                    status: "ACTIVE" as const,
                  },
                joined: true,
                canJoin: false,
                participantCount: item.participants.length,
                viewerRole: channel?.viewerRole ?? null,
                lastMessageAt: item.lastMessageAt,
                createdAt: item.createdAt,
              } satisfies ChatChannelListItem;
            }),
        ].filter(
          (channel, index, list) => list.findIndex((item) => item.id === channel.id) === index,
        )}
        loading={listLoading}
        joiningId={joiningId}
        error={browseError}
        onClose={() => setBrowseOpen(false)}
        onJoin={(channel) => void joinChannel(channel)}
        onOpen={(channel) => selectConversationById(channel.id)}
      />

      <SearchMessagesDialog
        open={searchOpen}
        conversations={conversations}
        initialConversationId={searchConversationId}
        onClose={() => setSearchOpen(false)}
        onOpenConversation={(conversationId) => selectConversationById(conversationId)}
      />

      <ChannelManagementDialog
        open={managementOpen}
        detail={channelDetail}
        viewerId={viewerId}
        onClose={() => setManagementOpen(false)}
        onUpdated={applyChannelDetail}
        onLeft={handleChannelLeft}
      />
    </div>
  );
};
