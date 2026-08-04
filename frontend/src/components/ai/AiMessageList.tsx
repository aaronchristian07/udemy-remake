import { useEffect, useRef } from "react";
import { Box } from "react-feather";
import type { CourseResponse } from "../../dto/course/courseDto";
import type { AIMessage } from "../../dto/ai/aiDto";
import { RecommendedCourseCards } from "./RecommendedCourseCards";

interface AiMessageListProps {
    messages: AIMessage[];
    recommendations: Record<string, number[]>;
    streamingContent: string;
    isStreaming: boolean;
    isLoading: boolean;
    error: string | null;
    emptyStateHint: string;
    suggestPrompts: string[];
    onSuggest: (prompt: string) => void;
    onCourseClick?: (course: CourseResponse) => void;
}

export function AssistantAvatar() {
    return (
        <div className="w-8 h-8 rounded-full bg-[#c67c5e]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Box size={14} className="text-[#c67c5e]" />
        </div>
    );
}

export function AiMessageList({
    messages,
    recommendations,
    streamingContent,
    isStreaming,
    isLoading,
    error,
    emptyStateHint,
    suggestPrompts,
    onSuggest,
    onCourseClick,
}: AiMessageListProps) {
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, streamingContent]);

    const showEmptyState = !isLoading && messages.length === 0 && !isStreaming;

    return (
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-3 [scrollbar-color:_#6b7280_#141414]">
            {isLoading && messages.length === 0 && (
                <div className="flex flex-col gap-3">
                    {[...Array(4)].map((_, i) => (
                        <div
                            key={i}
                            className={`flex gap-3 ${
                                i % 2 === 0 ? "justify-end" : "justify-start"
                            }`}
                        >
                            {i % 2 !== 0 && (
                                <div className="w-8 h-8 rounded-full bg-zinc-800 animate-pulse flex-shrink-0" />
                            )}
                            <div
                                className={`rounded-2xl animate-pulse bg-zinc-800 ${
                                    i % 2 === 0 ? "w-48 h-9" : "w-64 h-14"
                                }`}
                            />
                        </div>
                    ))}
                </div>
            )}

            {showEmptyState && (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
                    <div className="w-14 h-14 rounded-full bg-[#c67c5e]/10 flex items-center justify-center">
                        <Box size={28} className="text-[#c67c5e]" />
                    </div>
                    <div>
                        <p className="font-serif text-white text-lg">Ask me anything</p>
                        <p className="text-zinc-500 text-sm mt-1 max-w-xs">
                            {emptyStateHint}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2 justify-center mt-1">
                        {suggestPrompts.map((prompt) => (
                            <button
                                key={prompt}
                                onClick={() => onSuggest(prompt)}
                                className="px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-400 text-xs cursor-pointer hover:border-zinc-500 hover:text-white transition-colors duration-200 active:scale-95"
                            >
                                {prompt}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {messages.map((message) => {
                const courseIDs = recommendations[message.id];
                return (
                    <div key={message.id} className="flex flex-col">
                        <div
                            className={`flex gap-3 ${
                                message.role === "user"
                                    ? "justify-end"
                                    : "justify-start"
                            }`}
                        >
                            {message.role === "assistant" && <AssistantAvatar />}
                            <div
                                className={`max-w-[72%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                                    message.role === "user"
                                        ? "bg-[#c67c5e] text-white rounded-br-sm"
                                        : "bg-zinc-800 text-zinc-100 rounded-bl-sm"
                                }`}
                            >
                                <p className="break-words whitespace-pre-wrap">
                                    {message.content}
                                </p>
                            </div>
                        </div>

                        {message.role === "assistant" && courseIDs?.length ? (
                            <div className="ml-11 mt-1">
                                <RecommendedCourseCards
                                    courseIDs={courseIDs}
                                    onCourseClick={onCourseClick}
                                />
                            </div>
                        ) : null}
                    </div>
                );
            })}

            {isStreaming && (
                <div className="flex gap-3 justify-start">
                    <AssistantAvatar />
                    <div className="max-w-[72%] bg-zinc-800 rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm text-zinc-100 leading-relaxed">
                        {streamingContent ? (
                            <p className="break-words whitespace-pre-wrap">
                                {streamingContent}
                                <span className="inline-block w-1.5 h-3.5 bg-[#c67c5e] ml-0.5 animate-pulse rounded-sm align-middle" />
                            </p>
                        ) : (
                            <div className="flex items-center gap-1.5 py-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:0ms]" />
                                <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:150ms]" />
                                <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:300ms]" />
                            </div>
                        )}
                    </div>
                </div>
            )}

            {error && (
                <p className="font-serif text-red-400 text-sm text-center">{error}</p>
            )}

            <div ref={bottomRef} className="h-1" />
        </div>
    );
}
