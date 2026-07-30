import { useEffect, useRef } from 'react';
import { Send } from 'react-feather';

interface ChatMessage {
  id: string;
  body: string;
  senderName: string;
  isLecturer: boolean;
  sentAt: number;
}

interface Props {
  messages: ChatMessage[];
  input: string;
  onInputChange: (val: string) => void;
  onSend: () => void;
}

export function LivestreamChat({ messages, input, onInputChange, onSend }: Props) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <div className="w-72 flex-shrink-0 flex flex-col border-l border-zinc-800 bg-[#1b1b1b]">
      <div className="flex-shrink-0 px-4 py-3 border-b border-zinc-800">
        <p className="font-serif text-white text-sm tracking-wide">Live chat</p>
      </div>

      <div
        ref={listRef}
        className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-3 [scrollbar-color:_#6b7280_#1b1b1b]"
      >
        {messages.length === 0 ? (
          <p className="text-zinc-600 font-serif text-xs text-center mt-8">
            No messages yet. Say hello!
          </p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-xs font-semibold ${
                    msg.isLecturer ? 'text-[#c67c5e]' : 'text-zinc-300'
                  }`}
                >
                  {msg.senderName}
                </span>
                {msg.isLecturer && (
                  <span className="text-[9px] bg-[#c67c5e]/20 text-[#c67c5e] px-1.5 py-0.5 rounded-full uppercase tracking-widest">
                    Host
                  </span>
                )}
              </div>
              <p className="text-zinc-300 text-xs leading-relaxed break-words">{msg.body}</p>
            </div>
          ))
        )}
      </div>

      <div className="flex-shrink-0 border-t border-zinc-800 px-3 py-3 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Say something…"
          className="flex-1 bg-zinc-800 rounded-md text-white text-xs px-3 py-2 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-zinc-600 transition-colors duration-200"
        />
        <button
          onClick={onSend}
          disabled={!input.trim()}
          className="p-2 rounded-md bg-[#c67c5e] text-white hover:bg-[#b36b4d] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 active:scale-90 flex-shrink-0"
          aria-label="Send message"
        >
          <Send size={13} />
        </button>
      </div>
    </div>
  );
}
