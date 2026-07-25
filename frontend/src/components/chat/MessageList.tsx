import { useEffect, useRef } from 'react';
import { Loader } from 'react-feather';
import type { MessageItemDTO } from '../../dto/chat/chatDto';
import { useInfiniteScroll } from '../../hooks/useInfiniteScroll';

interface MessageListProps {
  messages: MessageItemDTO[];
  currentUserId: number;
  loadingHistory: boolean;
  hasMore: boolean;
  onLoadOlder: () => void;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function MessageSkeleton() {
  return (
    <div className="flex flex-col gap-3 px-4 py-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className={`animate-pulse flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}
        >
          <div
            className="h-8 bg-zinc-700 rounded-2xl"
            style={{ width: `${120 + (i % 3) * 60}px` }}
          />
        </div>
      ))}
    </div>
  );
}

export function MessageList({
  messages,
  currentUserId,
  loadingHistory,
  hasMore,
  onLoadOlder,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const prevScrollHeightRef = useRef<number>(0);

  const sentinelRef = useInfiniteScroll({
    onTrigger: onLoadOlder,
    enabled: hasMore && !loadingHistory,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const newScrollHeight = container.scrollHeight;
    const diff = newScrollHeight - prevScrollHeightRef.current;
    if (diff > 0 && prevScrollHeightRef.current > 0) {
      container.scrollTop += diff;
    }
    prevScrollHeightRef.current = newScrollHeight;
  }, [messages.length]);

  const isAtBottomRef = useRef(true);
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      isAtBottomRef.current = scrollHeight - scrollTop - clientHeight < 80;
    };
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (isAtBottomRef.current && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const grouped: { label: string; messages: MessageItemDTO[] }[] = [];
  messages.forEach((msg) => {
    const label = formatDateLabel(msg.created_at);
    const last = grouped[grouped.length - 1];
    if (last && last.label === label) {
      last.messages.push(msg);
    } else {
      grouped.push({ label, messages: [msg] });
    }
  });

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-1 [scrollbar-color:_#6b7280_#141414]"
    >
      <div ref={sentinelRef} className="h-1" />

      {loadingHistory && (
        <div className="flex justify-center py-3">
          <Loader size={16} className="text-zinc-500 animate-spin" />
        </div>
      )}

      {messages.length === 0 && loadingHistory && <MessageSkeleton />}

      {messages.length === 0 && !loadingHistory && (
        <div className="flex-1 flex items-center justify-center">
          <p className="font-serif text-zinc-600 text-sm">No messages yet. Say hello!</p>
        </div>
      )}

      {grouped.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <div className="flex items-center gap-3 my-3">
            <div className="flex-1 h-px bg-zinc-800" />
            <span className="text-zinc-600 text-xs font-serif flex-shrink-0">
              {group.label}
            </span>
            <div className="flex-1 h-px bg-zinc-800" />
          </div>

          {group.messages.map((msg, idx) => {
            const isMine = msg.sender_id === currentUserId;
            const prevMsg = group.messages[idx - 1];
            const isFirstInRun =
              !prevMsg || prevMsg.sender_id !== msg.sender_id;

            return (
              <div
                key={msg.id}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${
                  isFirstInRun ? 'mt-2' : 'mt-0.5'
                }`}
              >
                <div
                  className={`max-w-[65%] px-4 py-2 rounded-2xl text-sm leading-relaxed ${
                    isMine
                      ? 'bg-[#c67c5e] text-white rounded-br-sm'
                      : 'bg-zinc-800 text-zinc-100 rounded-bl-sm'
                  }`}
                >
                  <p className="break-words whitespace-pre-wrap">{msg.body}</p>
                  <p
                    className={`text-xs mt-1 ${
                      isMine ? 'text-white/60 text-right' : 'text-zinc-500'
                    }`}
                  >
                    {formatTime(msg.created_at)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      ))}

      <div ref={bottomRef} className="h-1" />
    </div>
  );
}
