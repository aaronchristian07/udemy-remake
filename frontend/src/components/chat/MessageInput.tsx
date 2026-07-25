import React, { useRef, useEffect } from 'react';
import { Send, WifiOff } from 'react-feather';

interface MessageInputProps {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled?: boolean;
  wsConnected: boolean;
  placeholder?: string;
}

export function MessageInput({
  value,
  onChange,
  onSend,
  disabled = false,
  wsConnected,
  placeholder = 'Type a message…',
}: MessageInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && wsConnected && value.trim()) {
        onSend();
      }
    }
  };

  const isDisabled = disabled || !wsConnected || !value.trim();

  return (
    <div className="border-t border-zinc-800 bg-[#1b1b1b] px-4 py-3">
      {/* Connection warning */}
      {!wsConnected && (
        <div className="flex items-center gap-2 mb-2 text-amber-500 text-xs font-serif">
          <WifiOff size={12} />
          <span>Reconnecting…</span>
        </div>
      )}

      <div className="flex items-end gap-3 bg-zinc-800/50 border border-zinc-700 rounded-xl px-4 py-2 focus-within:border-zinc-500 transition-colors duration-200">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={placeholder}
          disabled={disabled}
          className="flex-1 bg-transparent text-white text-sm placeholder:text-zinc-600 resize-none focus:outline-none leading-relaxed [scrollbar-color:_#6b7280_#141414] disabled:opacity-50"
          style={{ minHeight: '24px', maxHeight: '120px' }}
        />
        <button
          onClick={onSend}
          disabled={isDisabled}
          className="flex-shrink-0 w-8 h-8 rounded-lg bg-[#c67c5e] flex items-center justify-center transition-all duration-200 enabled:hover:bg-[#b56c4e] enabled:active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Send size={14} className="text-white" />
        </button>
      </div>

      <p className="text-zinc-700 text-xs mt-1.5 ml-1">
        Enter to send · Shift+Enter for new line
      </p>
    </div>
  );
}
