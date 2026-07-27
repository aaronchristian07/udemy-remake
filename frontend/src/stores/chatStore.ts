import { create } from 'zustand';
import type { ContactDTO, MessageItemDTO } from '../dto/chat/chatDto';

export const AI_CONVERSATION_ID = -1;

interface PerConversationState {
  messages: MessageItemDTO[];
  hasMore: boolean;
  nextCursor: number;
  loadingHistory: boolean;
}

interface ChatState {
  contacts: ContactDTO[];
  contactsLoading: boolean;
  contactsError: string | null;

  activeConversationId: number | null;

  conversations: Record<number, PerConversationState>;

  draft: string;

  wsConnected: boolean;

  setContacts: (contacts: ContactDTO[]) => void;
  setContactsLoading: (v: boolean) => void;
  setContactsError: (e: string | null) => void;

  setActiveConversation: (id: number | null) => void;

  prependMessages: (
    conversationId: number,
    messages: MessageItemDTO[],
    hasMore: boolean,
    nextCursor: number
  ) => void;

  appendMessage: (conversationId: number, message: MessageItemDTO) => void;

  setHistoryLoading: (conversationId: number, v: boolean) => void;

  initConversation: (conversationId: number) => void;

  setDraft: (v: string) => void;
  setWsConnected: (v: boolean) => void;

  updateContactLastMessage: (conversationId: number, preview: string, at: string) => void;
}


function emptyConversation(): PerConversationState {
  return { messages: [], hasMore: true, nextCursor: 0, loadingHistory: false };
}


export const useChatStore = create<ChatState>((set) => ({
  contacts: [],
  contactsLoading: false,
  contactsError: null,
  activeConversationId: null,
  conversations: {},
  draft: '',
  wsConnected: false,

  setContacts: (contacts) => set({ contacts }),
  setContactsLoading: (v) => set({ contactsLoading: v }),
  setContactsError: (e) => set({ contactsError: e }),

  setActiveConversation: (id) =>
    set((state) => {
      if (id !== null && !state.conversations[id]) {
        return {
          activeConversationId: id,
          conversations: { ...state.conversations, [id]: emptyConversation() },
        };
      }
      return { activeConversationId: id };
    }),

  prependMessages: (conversationId, messages, hasMore, nextCursor) =>
    set((state) => {
      const existing = state.conversations[conversationId] ?? emptyConversation();
      return {
        conversations: {
          ...state.conversations,
          [conversationId]: {
            ...existing,
            messages: [...messages, ...existing.messages],
            hasMore,
            nextCursor,
            loadingHistory: false,
          },
        },
      };
    }),

  appendMessage: (conversationId, message) =>
    set((state) => {
      const existing = state.conversations[conversationId] ?? emptyConversation();
      const alreadyExists = existing.messages.some((m) => m.id === message.id);
      if (alreadyExists) return state;
      return {
        conversations: {
          ...state.conversations,
          [conversationId]: {
            ...existing,
            messages: [...existing.messages, message],
          },
        },
      };
    }),

  setHistoryLoading: (conversationId, v) =>
    set((state) => {
      const existing = state.conversations[conversationId] ?? emptyConversation();
      return {
        conversations: {
          ...state.conversations,
          [conversationId]: { ...existing, loadingHistory: v },
        },
      };
    }),

  initConversation: (conversationId) =>
    set((state) => {
      if (state.conversations[conversationId]) return state;
      return {
        conversations: { ...state.conversations, [conversationId]: emptyConversation() },
      };
    }),

  setDraft: (v) => set({ draft: v }),
  setWsConnected: (v) => set({ wsConnected: v }),

  updateContactLastMessage: (conversationId, preview, at) =>
    set((state) => ({
      contacts: state.contacts.map((c) =>
        c.conversation_id === conversationId
          ? { ...c, last_message_preview: preview, last_message_at: at }
          : c
      ),
    })),
}));
