"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "@/context/AuthContext";
import { getApiBaseUrl } from "@/lib/config/env";
import { dispatchNotificationChangedEvent } from "@/features/notifications/utils/deleted-notifications-storage";
import type {
  ConnectConnectionState,
  ConnectPresenceDisplay,
  ConnectPresenceStatus,
  ConnectReadyEvent,
  ConversationUpdatedEvent,
  MarkReadResponse,
  PresenceChangedEvent,
  ReactionChangedEvent,
  ReadUpdatedEvent,
  MessageCreatedEvent,
  SendMessageInput,
  TypingChangedEvent,
} from "../types/connect.types";

/**
 * Operix Connect real-time provider (CONNECT-F1).
 *
 * One authenticated Socket.IO connection is shared by the whole shell:
 * Connect screens, the notification bell and any future listener. Components
 * never create their own socket.
 *
 * Security and lifecycle rules taken from the CONNECT-B3 gateway contract:
 * - authentication is the existing Better Auth session cookie, so the socket is
 *   opened with credentials and never with a token taken from storage,
 * - a socket only joins a conversation room after the server re-runs the REST
 *   access gate, so this client cannot widen access by subscribing,
 * - the connection is closed on logout and on authentication loss,
 * - reconnection uses bounded backoff, then reauthorizes every desired room,
 * - an eviction (`conversation:updated available=false`) removes the room from
 *   the desired set so a reconnect cannot silently re-enter it.
 */

export const CONNECT_WS_NAMESPACE = "/connect";

const CLIENT_EVENT = {
  SUBSCRIBE: "connect:subscribe",
  UNSUBSCRIBE: "connect:unsubscribe",
  MESSAGE_SEND: "message:send",
  MESSAGE_READ: "message:read",
  TYPING_START: "typing:start",
  TYPING_STOP: "typing:stop",
  PRESENCE_HEARTBEAT: "presence:heartbeat",
  PRESENCE_ACTIVITY: "presence:activity",
} as const;

const SERVER_EVENT = {
  READY: "connect:ready",
  MESSAGE_CREATED: "message:created",
  READ_UPDATED: "read:updated",
  REACTION_CHANGED: "reaction:changed",
  TYPING_CHANGED: "typing:changed",
  PRESENCE_CHANGED: "presence:changed",
  CONVERSATION_UPDATED: "conversation:updated",
  NOTIFICATION_CREATED: "notification:created",
} as const;

export type ConnectServerEventName = (typeof SERVER_EVENT)[keyof typeof SERVER_EVENT];

type Handler = (payload: unknown) => void;

export class ConnectRealtimeUnavailableError extends Error {
  constructor(message = "Live updates are not connected.") {
    super(message);
    this.name = "ConnectRealtimeUnavailableError";
  }
}

export class ConnectRealtimeRejectedError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ConnectRealtimeRejectedError";
    this.code = code;
  }
}

interface AckEnvelope<T> {
  ok: boolean;
  error?: { code?: unknown; message?: unknown };
  conversation?: { id: string };
  message?: T;
  created?: boolean;
  conversationId?: string;
  lastReadSequence?: string;
  lastReadAt?: string;
  unreadCount?: number;
  sequenceCounter?: string;
  typing?: boolean;
}

export interface ConnectRealtimeValue {
  connectionState: ConnectConnectionState;
  isOnline: boolean;
  selfStatus: ConnectPresenceStatus | "UNKNOWN";
  heartbeatIntervalMs: number;
  typingTimeoutMs: number;
  /** `UNKNOWN` is not `OFFLINE`: the server has not reported this user. */
  statusFor: (publicUserId: string) => ConnectPresenceDisplay;
  typingUserIds: (conversationId: string) => string[];
  subscribe: (conversationId: string) => Promise<boolean>;
  unsubscribe: (conversationId: string) => void;
  sendMessage: (
    conversationId: string,
    input: SendMessageInput,
  ) => Promise<{ message: MessageCreatedEvent["message"]; created: boolean }>;
  markRead: (conversationId: string, sequence: string) => Promise<MarkReadResponse>;
  startTyping: (conversationId: string) => void;
  stopTyping: (conversationId: string) => void;
  on: (event: ConnectServerEventName, handler: Handler) => () => void;
}

const ConnectRealtimeContext = createContext<ConnectRealtimeValue | null>(null);

const DEFAULT_TYPING_TIMEOUT_MS = 6_000;
const DEFAULT_HEARTBEAT_MS = 60_000;
const ACK_TIMEOUT_MS = 10_000;
const TYPING_SEND_INTERVAL_MS = 2_000;

const resolveOrigin = (): string => {
  const base = getApiBaseUrl();
  const url = new URL(base);
  return url.origin;
};

const readAckError = (ack: AckEnvelope<unknown>): { code: string; message: string } => {
  const code = typeof ack.error?.code === "string" ? ack.error.code : "REALTIME_REJECTED";
  const message =
    typeof ack.error?.message === "string" ? ack.error.message : "The live request was rejected.";
  return { code, message };
};

export const ConnectRealtimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { hydrationStatus, viewer } = useAuth();
  const isAuthenticated = hydrationStatus === "AUTHENTICATED" && viewer !== null;

  const [connectionState, setConnectionState] = useState<ConnectConnectionState>("IDLE");
  const [selfStatus, setSelfStatus] = useState<ConnectPresenceStatus | "UNKNOWN">("UNKNOWN");
  const [heartbeatIntervalMs, setHeartbeatIntervalMs] = useState(DEFAULT_HEARTBEAT_MS);
  const [typingTimeoutMs, setTypingTimeoutMs] = useState(DEFAULT_TYPING_TIMEOUT_MS);
  const [presenceByUser, setPresenceByUser] = useState<Record<string, ConnectPresenceStatus>>({});
  const [typingByConversation, setTypingByConversation] = useState<
    Record<string, Record<string, number>>
  >({});

  const socketRef = useRef<Socket | null>(null);
  const readyRef = useRef(false);
  const desiredRoomsRef = useRef<Set<string>>(new Set());
  const activeRoomsRef = useRef<Set<string>>(new Set());
  const handlersRef = useRef<Map<ConnectServerEventName, Set<Handler>>>(new Map());
  const lastTypingSentRef = useRef<Map<string, number>>(new Map());
  const typingTimeoutRef = useRef(typingTimeoutMs);
  const selfPublicIdRef = useRef<string | null>(null);

  useEffect(() => {
    typingTimeoutRef.current = typingTimeoutMs;
  }, [typingTimeoutMs]);

  const emitToListeners = useCallback((event: ConnectServerEventName, payload: unknown) => {
    const handlers = handlersRef.current.get(event);
    if (!handlers) return;

    for (const handler of handlers) {
      try {
        handler(payload);
      } catch {
        // A component listener must never break event delivery to the others.
      }
    }
  }, []);

  const emitWithAck = useCallback(
    <T,>(
      socket: Socket,
      event: string,
      payload: Record<string, unknown>,
    ): Promise<AckEnvelope<T> & { ok: true }> =>
      new Promise((resolve, reject) => {
        let settled = false;
        const timer = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          reject(new ConnectRealtimeUnavailableError("The live request timed out."));
        }, ACK_TIMEOUT_MS);

        socket.emit(event, payload, (ack: AckEnvelope<T> | undefined) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);

          if (!ack || ack.ok !== true) {
            const error = ack ? readAckError(ack) : null;
            reject(
              new ConnectRealtimeRejectedError(
                error?.code ?? "REALTIME_REJECTED",
                error?.message ?? "The live request was rejected.",
              ),
            );
            return;
          }

          resolve(ack as AckEnvelope<T> & { ok: true });
        });
      }),
    [],
  );

  /* ------------------------------------------------------------------ */
  /* Socket lifecycle                                                    */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    const activeRooms = activeRoomsRef.current;
    const desiredRooms = desiredRoomsRef.current;
    const typingSent = lastTypingSentRef.current;

    if (!isAuthenticated) {
      const existing = socketRef.current;
      socketRef.current = null;
      readyRef.current = false;
      desiredRooms.clear();
      activeRooms.clear();
      typingSent.clear();
      selfPublicIdRef.current = null;

      if (existing) {
        existing.removeAllListeners();
        existing.disconnect();
      }

      // Deferred so the effect itself does not cascade a synchronous render.
      const reset = window.setTimeout(() => {
        setConnectionState("IDLE");
        setSelfStatus("UNKNOWN");
        setPresenceByUser({});
        setTypingByConversation({});
      }, 0);

      return () => window.clearTimeout(reset);
    }

    let socket: Socket;
    let connectionTimer: number | null = null;

    try {
      socket = io(`${resolveOrigin()}${CONNECT_WS_NAMESPACE}`, {
        withCredentials: true,
        transports: ["websocket", "polling"],
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 8,
        reconnectionDelay: 1_000,
        reconnectionDelayMax: 15_000,
        randomizationFactor: 0.5,
        timeout: 15_000,
      });
    } catch {
      const fail = window.setTimeout(() => setConnectionState("OFFLINE"), 0);
      return () => window.clearTimeout(fail);
    }

    socketRef.current = socket;
    connectionTimer = window.setTimeout(() => setConnectionState("CONNECTING"), 0);

    const handleConnect = (): void => {
      setConnectionState("CONNECTING");
      readyRef.current = false;
      activeRoomsRef.current.clear();
    };

    const handleReady = (ready: ConnectReadyEvent): void => {
      readyRef.current = true;
      selfPublicIdRef.current = ready.user.id;
      setSelfStatus(ready.presence);
      setHeartbeatIntervalMs(
        Number.isFinite(ready.heartbeatIntervalMs) && ready.heartbeatIntervalMs >= 5_000
          ? ready.heartbeatIntervalMs
          : DEFAULT_HEARTBEAT_MS,
      );
      setTypingTimeoutMs(
        Number.isFinite(ready.typingTimeoutMs) && ready.typingTimeoutMs > 0
          ? ready.typingTimeoutMs
          : DEFAULT_TYPING_TIMEOUT_MS,
      );
      setConnectionState("ONLINE");

      // Reauthorize every room the UI still wants. The server re-runs the REST
      // access gate, so a revoked conversation simply fails here and stays out.
      for (const conversationId of desiredRoomsRef.current) {
        socket.emit(
          CLIENT_EVENT.SUBSCRIBE,
          { conversationId },
          (ack: AckEnvelope<{ sequenceCounter?: string }> | undefined) => {
            if (ack?.ok) {
              activeRoomsRef.current.add(conversationId);
              return;
            }

            // Reauthorization failed: the server denied the room after the
            // reconnect. Tell the UI exactly what the REST gate would say.
            desiredRoomsRef.current.delete(conversationId);
            activeRoomsRef.current.delete(conversationId);
            emitToListeners(SERVER_EVENT.CONVERSATION_UPDATED, {
              conversationId,
              available: false,
            } satisfies ConversationUpdatedEvent);
          },
        );
      }

      emitToListeners(SERVER_EVENT.READY, ready);
    };

    const handleDisconnect = (reason: string): void => {
      readyRef.current = false;
      activeRoomsRef.current.clear();
      setSelfStatus("UNKNOWN");

      if (reason === "io server disconnect" || reason === "io client disconnect") {
        setConnectionState("OFFLINE");
        return;
      }

      setConnectionState("RECONNECTING");
    };

    const handleConnectError = (): void => {
      readyRef.current = false;
      activeRoomsRef.current.clear();
      setConnectionState("RECONNECTING");
    };

    const handleReconnectFailed = (): void => {
      setConnectionState("OFFLINE");
    };

    const handleMessageCreated = (payload: MessageCreatedEvent): void => {
      emitToListeners(SERVER_EVENT.MESSAGE_CREATED, payload);
    };

    const handleReadUpdated = (payload: ReadUpdatedEvent): void => {
      emitToListeners(SERVER_EVENT.READ_UPDATED, payload);
    };

    const handleReactionChanged = (payload: ReactionChangedEvent): void => {
      emitToListeners(SERVER_EVENT.REACTION_CHANGED, payload);
    };

    const handlePresenceChanged = (payload: PresenceChangedEvent): void => {
      if (payload.userId === selfPublicIdRef.current) {
        setSelfStatus(payload.status);
        return;
      }

      setPresenceByUser((previous) => {
        if (previous[payload.userId] === payload.status) return previous;
        return { ...previous, [payload.userId]: payload.status };
      });
    };

    const handleTypingChanged = (payload: TypingChangedEvent): void => {
      setTypingByConversation((previous) => {
        const current = previous[payload.conversationId] ?? {};

        if (!payload.typing) {
          if (!(payload.userId in current)) return previous;
          const next = { ...current };
          delete next[payload.userId];
          return { ...previous, [payload.conversationId]: next };
        }

        return {
          ...previous,
          [payload.conversationId]: {
            ...current,
            [payload.userId]: Date.now() + typingTimeoutRef.current,
          },
        };
      });
    };

    const handleConversationUpdated = (payload: ConversationUpdatedEvent): void => {
      if (payload.available === false) {
        desiredRoomsRef.current.delete(payload.conversationId);
        activeRoomsRef.current.delete(payload.conversationId);
      }

      emitToListeners(SERVER_EVENT.CONVERSATION_UPDATED, payload);
    };

    const handleNotificationCreated = (payload: unknown): void => {
      // Reuse the existing notification state: the bell's unread-count hook
      // listens for this window event and reconciles over REST. Socket delivery
      // is best-effort, so the REST read remains the source of truth.
      dispatchNotificationChangedEvent();

      emitToListeners(SERVER_EVENT.NOTIFICATION_CREATED, payload);
    };

    socket.on("connect", handleConnect);
    socket.on(SERVER_EVENT.READY, handleReady);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.io.on("reconnect_failed", handleReconnectFailed);
    socket.on(SERVER_EVENT.MESSAGE_CREATED, handleMessageCreated);
    socket.on(SERVER_EVENT.READ_UPDATED, handleReadUpdated);
    socket.on(SERVER_EVENT.REACTION_CHANGED, handleReactionChanged);
    socket.on(SERVER_EVENT.PRESENCE_CHANGED, handlePresenceChanged);
    socket.on(SERVER_EVENT.TYPING_CHANGED, handleTypingChanged);
    socket.on(SERVER_EVENT.CONVERSATION_UPDATED, handleConversationUpdated);
    socket.on(SERVER_EVENT.NOTIFICATION_CREATED, handleNotificationCreated);

    return () => {
      if (connectionTimer !== null) window.clearTimeout(connectionTimer);
      socket.io.off("reconnect_failed", handleReconnectFailed);
      socket.removeAllListeners();
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
      readyRef.current = false;
      activeRooms.clear();
    };
  }, [emitToListeners, isAuthenticated, viewer?.userId]);

  /* ------------------------------------------------------------------ */
  /* Heartbeat / activity                                                */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (!isAuthenticated || connectionState !== "ONLINE") return undefined;

    const sendActivity = (): void => {
      const socket = socketRef.current;
      if (!socket?.connected) return;
      socket.emit(CLIENT_EVENT.PRESENCE_HEARTBEAT, {});
    };

    sendActivity();
    const interval = window.setInterval(sendActivity, Math.max(heartbeatIntervalMs, 15_000));

    const onVisibility = (): void => {
      if (document.visibilityState === "visible") sendActivity();
    };

    let lastActivitySent = 0;
    const onActivity = (): void => {
      const now = Date.now();
      if (now - lastActivitySent < 30_000) return;
      lastActivitySent = now;
      const socket = socketRef.current;
      if (socket?.connected) socket.emit(CLIENT_EVENT.PRESENCE_ACTIVITY, {});
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointerdown", onActivity);
    window.addEventListener("keydown", onActivity);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
    };
  }, [connectionState, heartbeatIntervalMs, isAuthenticated]);

  /* ------------------------------------------------------------------ */
  /* Typing expiry                                                       */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const interval = window.setInterval(() => {
      setTypingByConversation((previous) => {
        const now = Date.now();
        let changed = false;
        const next: Record<string, Record<string, number>> = {};

        for (const [conversationId, users] of Object.entries(previous)) {
          const kept: Record<string, number> = {};

          for (const [userId, expiresAt] of Object.entries(users)) {
            if (expiresAt > now) {
              kept[userId] = expiresAt;
            } else {
              changed = true;
            }
          }

          if (Object.keys(kept).length > 0) next[conversationId] = kept;
          else if (Object.keys(users).length > 0) changed = true;
        }

        return changed ? next : previous;
      });
    }, 1_000);

    return () => window.clearInterval(interval);
  }, [isAuthenticated]);

  /* ------------------------------------------------------------------ */
  /* Public API                                                          */
  /* ------------------------------------------------------------------ */

  const subscribe = useCallback(
    async (conversationId: string): Promise<boolean> => {
      desiredRoomsRef.current.add(conversationId);

      const socket = socketRef.current;
      if (!socket?.connected || !readyRef.current) {
        // The ready handler reauthorizes every desired room after reconnect.
        return false;
      }

      if (activeRoomsRef.current.has(conversationId)) return true;

      try {
        await emitWithAck(socket, CLIENT_EVENT.SUBSCRIBE, { conversationId });
        activeRoomsRef.current.add(conversationId);
        return true;
      } catch (error) {
        activeRoomsRef.current.delete(conversationId);

        if (error instanceof ConnectRealtimeRejectedError) {
          desiredRoomsRef.current.delete(conversationId);
          emitToListeners(SERVER_EVENT.CONVERSATION_UPDATED, {
            conversationId,
            available: false,
          } satisfies ConversationUpdatedEvent);
        }

        return false;
      }
    },
    [emitToListeners, emitWithAck],
  );

  const unsubscribe = useCallback((conversationId: string): void => {
    desiredRoomsRef.current.delete(conversationId);
    activeRoomsRef.current.delete(conversationId);

    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit(CLIENT_EVENT.UNSUBSCRIBE, { conversationId });
    }
  }, []);

  const sendMessage = useCallback(
    async (
      conversationId: string,
      input: SendMessageInput,
    ): Promise<{ message: MessageCreatedEvent["message"]; created: boolean }> => {
      const socket = socketRef.current;

      if (!socket?.connected || !readyRef.current) {
        throw new ConnectRealtimeUnavailableError();
      }

      const ack = await emitWithAck<MessageCreatedEvent["message"]>(
        socket,
        CLIENT_EVENT.MESSAGE_SEND,
        {
          conversationId,
          body: input.body,
          clientMessageId: input.clientMessageId,
        },
      );

      if (!ack.message) {
        throw new ConnectRealtimeRejectedError(
          "REALTIME_REJECTED",
          "The live send returned no message.",
        );
      }

      return { message: ack.message, created: ack.created === true };
    },
    [emitWithAck],
  );

  const markRead = useCallback(
    async (conversationId: string, sequence: string): Promise<MarkReadResponse> => {
      const socket = socketRef.current;

      if (!socket?.connected || !readyRef.current) {
        throw new ConnectRealtimeUnavailableError();
      }

      const ack = await emitWithAck<MarkReadResponse>(socket, CLIENT_EVENT.MESSAGE_READ, {
        conversationId,
        sequence,
      });

      return {
        lastReadSequence: ack.lastReadSequence ?? sequence,
        lastReadAt: ack.lastReadAt ?? new Date().toISOString(),
        unreadCount: typeof ack.unreadCount === "number" ? ack.unreadCount : 0,
      };
    },
    [emitWithAck],
  );

  const startTyping = useCallback((conversationId: string): void => {
    const socket = socketRef.current;
    if (!socket?.connected || !readyRef.current) return;
    if (!activeRoomsRef.current.has(conversationId)) return;

    const now = Date.now();
    const last = lastTypingSentRef.current.get(conversationId) ?? 0;
    if (now - last < TYPING_SEND_INTERVAL_MS) return;

    lastTypingSentRef.current.set(conversationId, now);
    socket.emit(CLIENT_EVENT.TYPING_START, { conversationId });
  }, []);

  const stopTyping = useCallback((conversationId: string): void => {
    lastTypingSentRef.current.delete(conversationId);

    const socket = socketRef.current;
    if (!socket?.connected || !readyRef.current) return;
    if (!activeRoomsRef.current.has(conversationId)) return;

    socket.emit(CLIENT_EVENT.TYPING_STOP, { conversationId });
  }, []);

  const statusFor = useCallback(
    (publicUserId: string): ConnectPresenceDisplay => {
      if (publicUserId === selfPublicIdRef.current) return selfStatus;
      return presenceByUser[publicUserId] ?? "UNKNOWN";
    },
    [presenceByUser, selfStatus],
  );

  const typingUserIds = useCallback(
    (conversationId: string): string[] => {
      const users = typingByConversation[conversationId];
      if (!users) return [];
      const now = Date.now();
      return Object.entries(users)
        .filter(([, expiresAt]) => expiresAt > now)
        .map(([userId]) => userId);
    },
    [typingByConversation],
  );

  const on = useCallback((event: ConnectServerEventName, handler: Handler): (() => void) => {
    const handlers = handlersRef.current.get(event) ?? new Set<Handler>();
    handlers.add(handler);
    handlersRef.current.set(event, handlers);

    return () => {
      const current = handlersRef.current.get(event);
      current?.delete(handler);
    };
  }, []);

  const value = useMemo<ConnectRealtimeValue>(
    () => ({
      connectionState,
      isOnline: connectionState === "ONLINE",
      selfStatus,
      heartbeatIntervalMs,
      typingTimeoutMs,
      statusFor,
      typingUserIds,
      subscribe,
      unsubscribe,
      sendMessage,
      markRead,
      startTyping,
      stopTyping,
      on,
    }),
    [
      connectionState,
      heartbeatIntervalMs,
      markRead,
      on,
      selfStatus,
      sendMessage,
      startTyping,
      statusFor,
      stopTyping,
      subscribe,
      typingTimeoutMs,
      typingUserIds,
      unsubscribe,
    ],
  );

  return (
    <ConnectRealtimeContext.Provider value={value}>{children}</ConnectRealtimeContext.Provider>
  );
};

export const useConnectRealtime = (): ConnectRealtimeValue => {
  const context = useContext(ConnectRealtimeContext);

  if (!context) {
    throw new Error("useConnectRealtime must be used within ConnectRealtimeProvider");
  }

  return context;
};
