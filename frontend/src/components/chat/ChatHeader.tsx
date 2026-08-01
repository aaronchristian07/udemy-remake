import { Box } from 'react-feather';
import type { ContactDTO } from '../../dto/chat/chatDto';
import { AI_CONVERSATION_ID } from '../../stores/chatStore';
import { useNavigate } from 'react-router';
import { useAuthStore } from '../../stores/authStore';

interface ChatHeaderProps {
  activeConversationId: number | null;
  contacts: ContactDTO[];
}

export function ChatHeader({ activeConversationId, contacts }: ChatHeaderProps) {
  const navigate = useNavigate();
  const currentUser = useAuthStore.getState().user;

  if (activeConversationId === null) return null;

  if (activeConversationId === AI_CONVERSATION_ID) {
    return (
      <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800 bg-[#1b1b1b]">
        <div className="w-9 h-9 rounded-full bg-[#c67c5e]/20 flex items-center justify-center">
          <Box size={18} className="text-[#c67c5e]" />
        </div>
        <div>
          <p className="text-white text-sm font-medium">AI Assistant</p>
          <p className="text-zinc-500 text-xs">Course recommendations & Q&A</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-emerald-500 text-xs">Online</span>
        </div>
      </div>
    );
  }

  const contact = contacts.find((c) => c.conversation_id === activeConversationId);
  if (!contact) return null;

  return (
    <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800 bg-[#1b1b1b]">
      <div className="w-9 h-9 rounded-full overflow-hidden bg-zinc-700 flex-shrink-0">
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

      <div>
        <button
          onClick={() => {
            const profilePath = currentUser?.role === "lecturer"
              ? `/profile/${contact.counterpart_user_id}`
              : `/lecturer/profile/${contact.counterpart_user_id}`;
            navigate(profilePath);
          }}
          className="text-white text-sm font-medium hover:underline cursor-pointer text-left"
        >
          {contact.counterpart_username}
        </button>
        <p className="text-zinc-500 text-xs truncate max-w-xs">{contact.course_title}</p>
      </div>
    </div>
  );
}
