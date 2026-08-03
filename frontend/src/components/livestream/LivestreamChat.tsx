import { useEffect, useRef, useState } from 'react';
import { CornerUpLeft, Send, X } from 'react-feather';

export interface ChatMessageReply {
  id: string;
  senderName: string;
  body: string;
  isLecturer: boolean;
}

export interface ChatMessage {
  id: string;
  body: string;
  senderName: string;
  isLecturer: boolean;
  sentAt: number;
  replyTo?: ChatMessageReply;
}

interface Props {
  messages: ChatMessage[];
  input: string;
  onInputChange: (val: string) => void;
  onSend: () => void;
  replyTarget: ChatMessageReply | null;
  onReply: (message: ChatMessage) => void;
  onCancelReply: () => void;
}

export function LivestreamChat({
  messages,
  input,
  onInputChange,
  onSend,
  replyTarget,
  onReply,
  onCancelReply,
}: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const scrollToMessage = (id: string) => {
    const el = messageRefs.current[id];
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedId(id);
    window.setTimeout(() => {
      setHighlightedId((cur) => (cur === id ? null : cur));
    }, 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    } else if (e.key === 'Escape' && replyTarget) {
      onCancelReply();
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
            <div
              key={msg.id}
              ref={(el) => {
                messageRefs.current[msg.id] = el;
              }}
              className={`group relative flex flex-col gap-0.5 -mx-2 px-2 py-1 rounded-md transition-colors duration-500 ${
                highlightedId === msg.id ? 'bg-zinc-800/70' : ''
              }`}
            >
              <button
                onClick={() => onReply(msg)}
                className="absolute top-0 right-1 opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-white transition-opacity duration-150 p-0.5"
                aria-label="Reply to this message"
                title="Reply"
              >
                <CornerUpLeft size={11} />
              </button>

              {msg.replyTo && (
                <button
                  onClick={() => scrollToMessage(msg.replyTo!.id)}
                  className="flex items-start gap-1 mb-0.5 pl-1.5 border-l-2 border-zinc-600 hover:border-[#c67c5e] text-left transition-colors duration-150 max-w-[85%]"
                  title="Jump to original message"
                >
                  <span
                    className={`text-[10px] truncate ${
                      msg.replyTo.isLecturer ? 'text-[#c67c5e]/80' : 'text-zinc-500'
                    }`}
                  >
                    <span className="font-semibold">{msg.replyTo.senderName}</span>{' '}
                    {msg.replyTo.body}
                  </span>
                </button>
              )}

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

      {replyTarget && (
        <div className="flex-shrink-0 flex items-center gap-2 px-3 py-2 border-t border-zinc-800 bg-zinc-900/60">
          <CornerUpLeft size={12} className="text-zinc-500 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-zinc-500">
              Replying to{' '}
              <span className={replyTarget.isLecturer ? 'text-[#c67c5e]' : 'text-zinc-300'}>
                {replyTarget.senderName}
              </span>
            </p>
            <p className="text-xs text-zinc-400 truncate">{replyTarget.body}</p>
          </div>
          <button
            onClick={onCancelReply}
            className="text-zinc-500 hover:text-white flex-shrink-0 transition-colors duration-150"
            aria-label="Cancel reply"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex-shrink-0 border-t border-zinc-800 px-3 py-3 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={replyTarget ? `Reply to ${replyTarget.senderName}…` : 'Say something…'}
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
