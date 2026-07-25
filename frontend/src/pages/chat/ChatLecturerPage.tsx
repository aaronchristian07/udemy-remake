import { useCallback, useEffect } from 'react';
import { useChatStore } from '../../stores/chatStore';
import { getContacts, getMessages, getChatWsUrl } from '../../api/chat/chatApi';
import { useWebSocket } from '../../hooks/useWebSocket';
import type { WsServerFrame, WsOutboundMessage } from '../../dto/chat/chatDto';

import { ChatSidebar } from '../../components/chat/ChatSidebar';
import { ChatHeader } from '../../components/chat/ChatHeader';
import { MessageList } from '../../components/chat/MessageList';
import { MessageInput } from '../../components/chat/MessageInput';

function useCurrentUserId(): number {
  return Number(localStorage.getItem('user_id') ?? 0);
}
function useAccessToken(): string {
  return localStorage.getItem('access_token') ?? '';
}


export default function ChatLecturerPage() {
  const currentUserId = useCurrentUserId();
  const accessToken = useAccessToken();

  const {
    contacts,
    contactsLoading,
    contactsError,
    activeConversationId,
    conversations,
    draft,
    wsConnected,
    setContacts,
    setContactsLoading,
    setContactsError,
    setActiveConversation,
    prependMessages,
    appendMessage,
    setHistoryLoading,
    initConversation,
    setDraft,
    setWsConnected,
    updateContactLastMessage,
  } = useChatStore();

  useEffect(() => {
    (async () => {
      setContactsLoading(true);
      setContactsError(null);
      try {
        const { contacts } = await getContacts();
        setContacts(contacts);
      } catch {
        setContactsError('Failed to load student conversations.');
      } finally {
        setContactsLoading(false);
      }
    })();
  }, []);

  const wsUrl = accessToken ? getChatWsUrl(accessToken) : '';

  const handleWsMessage = useCallback(
    (frame: WsServerFrame) => {
      if (frame.type === 'error') {
        console.error('[Chat WS] Server error:', frame.error);
        return;
      }
      if (frame.type === 'message') {
        const msg: WsOutboundMessage = frame;
        appendMessage(msg.conversation_id, {
          id: msg.id,
          sender_id: msg.sender_id,
          body: msg.body,
          created_at: msg.created_at,
        });
        updateContactLastMessage(msg.conversation_id, msg.body, msg.created_at);
      }
    },
    [appendMessage, updateContactLastMessage]
  );

  const { send, isConnected } = useWebSocket({
    url: wsUrl,
    onMessage: handleWsMessage,
    onOpen: () => setWsConnected(true),
    onClose: () => setWsConnected(false),
    onError: () => setWsConnected(false),
  });

  useEffect(() => {
    if (activeConversationId === null) return;

    const conv = conversations[activeConversationId];
    if (conv && conv.messages.length > 0) return;

    initConversation(activeConversationId);

    (async () => {
      setHistoryLoading(activeConversationId, true);
      try {
        const res = await getMessages(activeConversationId, 0, 20);
        prependMessages(
          activeConversationId,
          res.messages,
          res.has_more,
          res.next_cursor
        );
      } catch {
        setHistoryLoading(activeConversationId, false);
      }
    })();
  }, [activeConversationId]);

  const handleLoadOlder = useCallback(async () => {
    if (activeConversationId === null) return;
    const conv = conversations[activeConversationId];
    if (!conv || conv.loadingHistory || !conv.hasMore) return;

    setHistoryLoading(activeConversationId, true);
    try {
      const res = await getMessages(activeConversationId, conv.nextCursor, 20);
      prependMessages(
        activeConversationId,
        res.messages,
        res.has_more,
        res.next_cursor
      );
    } catch {
      setHistoryLoading(activeConversationId, false);
    }
  }, [activeConversationId, conversations]);

  const handleSend = useCallback(() => {
    if (!draft.trim() || activeConversationId === null) return;
    if (!isConnected()) return;

    send({ conversation_id: activeConversationId, body: draft.trim() });
    setDraft('');
  }, [draft, activeConversationId, send, isConnected]);

  const handleSelectContact = useCallback(
    (conversationId: number) => {
      setActiveConversation(conversationId);
    },
    [setActiveConversation]
  );

  const activeConv =
    activeConversationId !== null ? conversations[activeConversationId] : null;

  return (
    <div className="bg-[#141414] h-full w-full flex overflow-hidden">
      <ChatSidebar
        contacts={contacts}
        loading={contactsLoading}
        error={contactsError}
        activeConversationId={activeConversationId}
        currentUserId={currentUserId}
        showAiEntry={false}
        onSelectContact={handleSelectContact}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {activeConversationId === null ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
            <div className="w-14 h-14 rounded-full bg-zinc-800 flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-zinc-600">
                <path
                  d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="font-serif text-zinc-500 text-lg">No conversation selected</p>
            <p className="text-zinc-700 text-sm max-w-xs">
              Select a student from the sidebar to view their messages.
            </p>
          </div>
        ) : (
          <>
            <ChatHeader
              activeConversationId={activeConversationId}
              contacts={contacts}
            />
            <MessageList
              messages={activeConv?.messages ?? []}
              currentUserId={currentUserId}
              loadingHistory={activeConv?.loadingHistory ?? false}
              hasMore={activeConv?.hasMore ?? false}
              onLoadOlder={handleLoadOlder}
            />
            <MessageInput
              value={draft}
              onChange={setDraft}
              onSend={handleSend}
              wsConnected={wsConnected}
              placeholder="Reply to your student…"
            />
          </>
        )}
      </div>
    </div>
  );
}
