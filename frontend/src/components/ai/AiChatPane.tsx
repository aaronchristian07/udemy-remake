import { useCallback, useState } from "react";
import { Box, RefreshCw, Square } from "react-feather";
import { MessageInput } from "../chat/MessageInput";
import type { CourseResponse } from "../../dto/course/courseDto";
import { useAIChat, type AIChatMode } from "../../hooks/useAIChat";
import { AiMessageList } from "./AiMessageList";
import { AiSessionList } from "./AiSessionList";
const SUGGEST_PROMPTS: Record<AIChatMode, string[]> = {
    recommend: [
        "Recommend a beginner course for me",
        "What courses cover machine learning?",
        "What's popular right now?",
    ],
    course: [
        "Summarize what I just learned",
        "Explain this concept in simpler terms",
        "Give me a practice question on this topic",
    ],
};

const EMPTY_STATE_HINT: Record<AIChatMode, string> = {
    recommend: "I can recommend courses based on your interests.",
    course: "I have context of this course's materials and can clarify any concept.",
};

interface AiChatPaneProps {
    mode?: AIChatMode;
    courseID?: number;
    onCourseClick?: (course: CourseResponse) => void;
}

export function AiChatPane({
    mode = "recommend",
    courseID,
    onCourseClick,
}: AiChatPaneProps) {
    const {
        sessions,
        activeSession,
        messages,
        recommendations,
        streamingContent,
        isStreaming,
        isLoading,
        error,
        selectSession,
        createNewSession,
        sendMessage,
        cancelStream,
    } = useAIChat({ mode, courseID });

    const [draft, setDraft] = useState("");

    const handleSend = useCallback(() => {
        if (!draft.trim() || isStreaming) return;
        sendMessage(draft);
        setDraft("");
    }, [draft, isStreaming, sendMessage]);

    const handleSuggest = useCallback(
        (prompt: string) => {
            if (isStreaming) return;
            sendMessage(prompt);
            setDraft("");
        },
        [isStreaming, sendMessage]
    );

    return (
        <div className="flex h-full w-full overflow-hidden bg-[#141414]">
            <AiSessionList
                sessions={sessions}
                activeSession={activeSession}
                onSelect={selectSession}
                onNew={createNewSession}
                isLoading={isLoading && sessions.length === 0}
            />

            <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
                <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800 bg-[#1b1b1b] flex-shrink-0">
                    <div className="w-9 h-9 rounded-full bg-[#c67c5e]/20 flex items-center justify-center flex-shrink-0">
                        <Box size={18} className="text-[#c67c5e]" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-white text-sm font-medium truncate">
                            {activeSession && activeSession.title !== "New chat"
                                ? activeSession.title
                                : "AI Assistant"}
                        </p>
                        <p className="text-zinc-500 text-xs">
                            {mode === "course"
                                ? "Ask about the course material"
                                : "Get course recommendations"}
                        </p>
                    </div>

                    <div className="ml-auto flex items-center gap-3">
                        {isStreaming && (
                            <button
                                onClick={cancelStream}
                                title="Stop generating"
                                className="cursor-pointer text-zinc-500 hover:text-red-400 transition-colors duration-200 active:scale-95"
                            >
                                <Square size={14} />
                            </button>
                        )}
                        <button
                            onClick={createNewSession}
                            title="New session"
                            disabled={isLoading}
                            className="cursor-pointer text-zinc-600 hover:text-zinc-400 transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
                        >
                            <RefreshCw size={15} />
                        </button>
                    </div>
                </div>

                {!activeSession && !isLoading ? (
                    <div className="flex flex-col items-center justify-center flex-1 gap-4 text-center px-6">
                        <div className="w-14 h-14 rounded-full bg-[#c67c5e]/10 flex items-center justify-center">
                            <Box size={28} className="text-[#c67c5e]" />
                        </div>
                        <div>
                            <p className="font-serif text-white text-lg">
                                Hi, I'm your course assistant
                            </p>
                            <p className="text-zinc-500 text-sm mt-1 max-w-xs">
                                {mode === "course"
                                    ? "I have full context of this course's materials. Ask me anything."
                                    : "Ask me about courses or what you should learn next."}
                            </p>
                        </div>
                        <button
                            onClick={createNewSession}
                            className="px-5 py-2 rounded-md bg-[#c67c5e] text-white text-sm font-serif cursor-pointer hover:bg-[#b56b4d] transition-colors duration-200 active:scale-95"
                        >
                            Start a session
                        </button>
                        {error && (
                            <p className="font-serif text-red-400 text-sm">{error}</p>
                        )}
                    </div>
                ) : (
                    <>
                        <AiMessageList
                            messages={messages}
                            recommendations={recommendations}
                            streamingContent={streamingContent}
                            isStreaming={isStreaming}
                            isLoading={isLoading}
                            error={error}
                            emptyStateHint={EMPTY_STATE_HINT[mode]}
                            suggestPrompts={SUGGEST_PROMPTS[mode]}
                            onSuggest={handleSuggest}
                            onCourseClick={onCourseClick}
                        />

                        <MessageInput
                            value={draft}
                            onChange={setDraft}
                            onSend={handleSend}
                            disabled={isStreaming || isLoading || !activeSession}
                            wsConnected={true}
                            placeholder={
                                mode === "course"
                                    ? "Ask about the course…"
                                    : "Ask your course assistant…"
                            }
                        />
                    </>
                )}
            </div>
        </div>
    );
}
