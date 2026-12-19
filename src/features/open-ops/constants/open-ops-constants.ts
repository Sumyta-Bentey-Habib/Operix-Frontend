export const OPEN_OPS_TITLE_MAX_LENGTH = 80;
export const OPEN_OPS_MESSAGE_MIN_LENGTH = 3;
export const OPEN_OPS_MESSAGE_MAX_LENGTH = 1000;
export const OPEN_OPS_CONVERSATION_PAGE_SIZE = 20;
export const OPEN_OPS_MESSAGE_PAGE_SIZE = 30;
export const OPEN_OPS_NEW_CHAT_KEY = "__new_chat__";
export const OPEN_OPS_DEFAULT_TITLE = "New conversation";

export const OPEN_OPS_STRINGS = {
  pageTitle: "Open Ops",
  assistantName: "Open Ops",
  assistantBadge: "AI",
  headerBadge: "AI Assistant",
  historyTitle: "Conversation history",
  newChat: "New Chat",
  creatingChat: "Creating…",
  noConversationsTitle: "No conversations yet",
  noConversationsBody: "Start a new chat to ask about the Operix work you are allowed to see.",
  listError: "Conversations could not be loaded. Try again.",
  loadMore: "Load more conversations",
  loadingMore: "Loading…",
  loadEarlierMessages: "Load earlier messages",
  loadingEarlierMessages: "Loading earlier messages…",
  retry: "Retry",
  rename: "Rename",
  delete: "Delete",
  conversationsActions: "Conversation actions",
  workspaceSubtitle: "Your AI workspace for authorized Operix insights.",
  memberCapabilities: "Task queries for your assigned scope.",
  adminCapabilities: "Task queries and current Operations Snapshot.",
  composerLabel: "Message Open Ops",
  composerPlaceholder: "Ask about overdue Tasks or current operations…",
  send: "Send message",
  sending: "Waiting for Open Ops…",
  pendingAssistant: "Open Ops is checking authorized Operix data…",
  pendingUser: "Sending",
  retrySend: "Retry sending",
  dismiss: "Dismiss",
  close: "Close",
  openHistory: "Open conversation history",
  closeHistory: "Close conversation history",
  mobileHistoryTitle: "Conversation history",
  emptyTitle: "Ask about your authorized Operix work",
  emptySubtitle:
    "Ask a read-only question about Tasks or current operations. Each answer uses your current access.",
  capabilitiesLabel: "Available in this workspace",
  examplesLabel: "Try asking",
  answerLabel: "Answer",
  clarificationLabel: "Clarification needed",
  unsupportedLabel: "Not supported",
  highlightsLabel: "Highlights",
  matchingTasksLabel: "Matching Tasks",
  snapshotLabel: "Operations Snapshot",
  limitationsLabel: "Limitations",
  confidenceLabel: "Confidence",
  viewTask: "View Task",
  renameTitle: "Rename conversation",
  renameLabel: "Conversation title",
  renameSave: "Save title",
  renameSaving: "Saving…",
  renameRequired: "Enter a title.",
  deleteTitle: "Delete conversation",
  deleteConfirm: "Delete conversation",
  deleteDeleting: "Deleting…",
  cancel: "Cancel",
  confirmationRequired: "Conversation deleted.",
  draftRetained: "Your draft is still here so you can retry.",
  accountInactive:
    "Your account is inactive. Open Ops is unavailable until your account is active again.",
  accountSuspended:
    "Your account is suspended. Open Ops is unavailable until your account is active again.",
  unavailableConversation:
    "This conversation is not available. It may have been removed, or it does not belong to this account.",
  conversationDeleted: "Conversation deleted.",
  conversationRenamed: "Conversation renamed.",
  draftKeptInNewChat:
    "This conversation is no longer available. Your draft was moved to a new chat.",
  moreActions: "More actions for conversation",
} as const;
