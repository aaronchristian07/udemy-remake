import { useState, useRef, useEffect, useCallback } from 'react';
import { Box, RefreshCw } from 'react-feather';
import { MessageInput } from './MessageInput';

interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface AiChatPaneProps {
  currentUserId: number;
}

async function postAiMessage(
  message: string,
  history: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
  const res = await fetch('/api/ai/chat/recommend', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('access_token') ?? ''}`,
    },
    body: JSON.stringify({ message, history }),
  });
  if (!res.ok) throw new Error('AI request failed');
  const data = await res.json() as { reply: string };
  return data.reply;
}

// export function AiChatPane({ currentUserId }: AiChatPaneProps) {
export function AiChatPane({}: AiChatPaneProps) {
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = useCallback(async () => {
    const trimmed = draft.trim();
    if (!trimmed || loading) return;

    const userMsg: AiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraft('');
    setLoading(true);
    setError(null);

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const reply = await postAiMessage(trimmed, history);
      const aiMsg: AiMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setError('Failed to reach AI assistant. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [draft, messages, loading]);

  const handleClear = () => {
    setMessages([]);
    setError(null);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800 bg-[#1b1b1b]">
        <div className="w-9 h-9 rounded-full bg-[#c67c5e]/20 flex items-center justify-center">
          <Box size={18} className="text-[#c67c5e]" />
        </div>
        <div>
          <p className="text-white text-sm font-medium">AI Assistant</p>
          <p className="text-zinc-500 text-xs">Ask about courses or get recommendations</p>
        </div>
        <button
          onClick={handleClear}
          title="New conversation"
          className="ml-auto text-zinc-600 hover:text-zinc-400 transition-colors duration-200"
        >
          <RefreshCw size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 [scrollbar-color:_#6b7280_#141414]">
        {messages.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
            <div className="w-14 h-14 rounded-full bg-[#c67c5e]/10 flex items-center justify-center">
              <Box size={28} className="text-[#c67c5e]" />
            </div>
            <div>
              <p className="font-serif text-white text-lg">Hi, I'm your course assistant</p>
              <p className="text-zinc-500 text-sm mt-1 max-w-xs">
                Ask me about course materials, get recommendations, or clarify anything you're learning.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {[
                'Recommend a beginner course',
                'What courses cover machine learning?',
                'Explain a concept from my course',
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => { setDraft(prompt); }}
                  className="px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-400 text-xs hover:border-zinc-500 hover:text-white transition-colors duration-200"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-[#c67c5e]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Box size={14} className="text-[#c67c5e]" />
              </div>
            )}
            <div
              className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#c67c5e] text-white rounded-br-sm'
                  : 'bg-zinc-800 text-zinc-100 rounded-bl-sm'
              }`}
            >
              <p className="break-words whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-full bg-[#c67c5e]/20 flex items-center justify-center flex-shrink-0">
              <Box size={14} className="text-[#c67c5e]" />
            </div>
            <div className="bg-zinc-800 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:0ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}

        {error && (
          <p className="font-serif text-red-400 text-sm text-center">{error}</p>
        )}

        <div ref={bottomRef} className="h-1" />
      </div>

      <MessageInput
        value={draft}
        onChange={setDraft}
        onSend={handleSend}
        disabled={loading}
        wsConnected={true}
        placeholder="Ask your course assistant…"
      />
    </div>
  );
}
