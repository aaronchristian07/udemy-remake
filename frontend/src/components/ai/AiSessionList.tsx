import { MessageSquare, Plus } from "react-feather";
import type { AISession } from "../../dto/ai/aiDto";

interface AiSessionListProps {
    sessions: AISession[];
    activeSession: AISession | null;
    onSelect: (session: AISession) => void;
    onNew: () => void;
    isLoading: boolean;
}

function formatDate(iso: string): string {
    const date = new Date(iso);
    const diffDays = Math.floor(
        (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 0)
        return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return date.toLocaleDateString([], { weekday: "short" });
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function AiSessionList({
    sessions,
    activeSession,
    onSelect,
    onNew,
    isLoading,
}: AiSessionListProps) {
    return (
        <div className="flex flex-col h-full bg-[#1b1b1b] border-r-2 border-zinc-800 w-56 flex-shrink-0">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 flex-shrink-0">
                <span className="text-zinc-400 text-xs uppercase tracking-widest">
                    Sessions
                </span>
                <button
                    onClick={onNew}
                    disabled={isLoading}
                    title="New session"
                    className="cursor-pointer text-zinc-500 hover:text-[#c67c5e] transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
                >
                    <Plus size={16} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto [scrollbar-color:_#6b7280_#1b1b1b]">
                {isLoading && sessions.length === 0 && (
                    <div className="flex flex-col gap-2 px-3 py-3">
                        {[...Array(3)].map((_, i) => (
                            <div
                                key={i}
                                className="rounded-md bg-zinc-800 h-12 animate-pulse"
                            />
                        ))}
                    </div>
                )}

                {!isLoading && sessions.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full gap-2 px-4 text-center">
                        <MessageSquare size={20} className="text-zinc-700" />
                        <p className="text-zinc-600 text-xs font-serif">
                            No sessions yet
                        </p>
                    </div>
                )}

                {sessions.map((session) => {
                    const isActive = activeSession?.id === session.id;
                    return (
                        <button
                            key={session.id}
                            onClick={() => onSelect(session)}
                            className={`w-full text-left px-3 py-2.5 flex flex-col gap-0.5 border-b border-zinc-800/50 cursor-pointer transition-colors duration-150 ${
                                isActive
                                    ? "bg-[#c67c5e]/10 border-l-2 border-l-[#c67c5e]"
                                    : "hover:bg-zinc-800/60"
                            }`}
                        >
                            <span
                                className={`text-xs font-serif truncate leading-snug ${
                                    isActive ? "text-white" : "text-zinc-300"
                                }`}
                            >
                                {session.title}
                            </span>
                            <span className="text-[10px] text-zinc-600">
                                {formatDate(session.created_at)}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
