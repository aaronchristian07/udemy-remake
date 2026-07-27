import { MessageSquare, Box } from 'react-feather';
import type { ContactDTO } from '../../dto/chat/chatDto';
import { AI_CONVERSATION_ID } from '../../stores/chatStore';
import { useEffect } from 'react';

interface ChatSidebarProps {
  contacts: ContactDTO[];
  loading: boolean;
  error: string | null;
  activeConversationId: number | null;
  currentUserId: number;
  showAiEntry?: boolean;
  onSelectContact: (conversationId: number) => void;
  onSelectAi?: () => void;
}

function formatRelativeTime(iso: string): string {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function SidebarSkeleton() {
  return (
    <div className="flex flex-col gap-1 px-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse flex items-center gap-3 px-3 py-3 rounded-lg"
        >
          <div className="w-10 h-10 rounded-full bg-zinc-700 flex-shrink-0" />
          <div className="flex-1 flex flex-col gap-2">
            <div className="h-3 bg-zinc-700 rounded w-2/3" />
            <div className="h-2 bg-zinc-800 rounded w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChatSidebar({
  contacts = [],
  loading,
  error,
  activeConversationId,
  // currentUserId,
  showAiEntry = false,
  onSelectContact,
  onSelectAi,
}: ChatSidebarProps) {
  const isAiActive = activeConversationId === AI_CONVERSATION_ID;
  useEffect(() => {
    if (!contacts) {
      console.error("NULL contacts")
    } else if (contacts == undefined) {
      console.log("contacts undefined")
    } else {
      console.log("contacts body present")
      console.log(contacts.length)
    }
  }, [])

  return (
    <div className="flex flex-col h-full bg-[#1b1b1b] border-r-2 border-zinc-800 w-72 flex-shrink-0">
      <div className="px-5 py-4 border-b border-zinc-800">
        <h2 className="font-serif text-white text-lg tracking-wide flex items-center gap-2">
          <MessageSquare size={18} className="text-[#c67c5e]" />
          Messages
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto py-2 [scrollbar-color:_#6b7280_#1b1b1b]">
        {showAiEntry && (
          <button
            onClick={onSelectAi}
            className={`w-full flex items-center gap-3 px-4 py-3 transition-all duration-200 text-left ${
              isAiActive
                ? 'bg-[#c67c5e]/10 border-l-2 border-[#c67c5e]'
                : 'hover:bg-zinc-800/50 border-l-2 border-transparent'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-[#c67c5e]/20 flex items-center justify-center flex-shrink-0">
              <Box size={20} className="text-[#c67c5e]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">AI Assistant</p>
              <p className="text-zinc-500 text-xs truncate">Ask about courses</p>
            </div>
          </button>
        )}

        {showAiEntry && /* contacts &&*/ contacts.length > 0 && (
          <div className="mx-4 my-1 border-t border-zinc-800" />
        )}

        {loading && <SidebarSkeleton />}

        {error && !loading && (
          <p className="px-5 py-4 font-serif text-red-400 text-sm">{error}</p>
        )}

        {!loading && !error && /* contacts &&*/ contacts.length === 0 && !showAiEntry && (
          <p className="px-5 py-6 font-serif text-zinc-500 text-sm text-center">
            No conversations yet.
          </p>
        )}
        {!loading && !error && /* contacts &&*/ contacts.length === 0 && showAiEntry && (
          <p className="px-5 py-3 font-serif text-zinc-600 text-xs text-center">
            Start chatting with a lecturer from your enrolled courses.
          </p>
        )}

        {!loading && contacts &&
          contacts.map((contact) => {
            const isActive = activeConversationId === contact.conversation_id;
            return (
              <button
                key={contact.conversation_id}
                onClick={() => onSelectContact(contact.conversation_id)}
                className={`w-full flex items-center gap-3 px-4 py-3 transition-all duration-200 text-left ${
                  isActive
                    ? 'bg-[#c67c5e]/10 border-l-2 border-[#c67c5e]'
                    : 'hover:bg-zinc-800/50 border-l-2 border-transparent'
                }`}
              >
                <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-zinc-700">
                  {contact.counterpart_profile_picture ? (
                    <img
                      src={contact.counterpart_profile_picture}
                      alt={contact.counterpart_username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-400 text-sm font-semibold">
                      {contact.counterpart_username.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-1">
                    <p className="text-white text-sm font-medium truncate">
                      {contact.counterpart_username}
                    </p>
                    <span className="text-zinc-600 text-xs flex-shrink-0">
                      {formatRelativeTime(contact.last_message_at ?? "")}
                    </span>
                  </div>
                  <p className="text-zinc-500 text-xs truncate mt-0.5">
                    {contact.course_title}
                  </p>
                  {contact.last_message_preview && (
                    <p className="text-zinc-600 text-xs truncate mt-0.5">
                      {contact.last_message_preview}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
      </div>
    </div>
  );
}
