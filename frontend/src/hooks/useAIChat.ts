import { useCallback, useEffect, useRef, useState } from "react";
import { createSession, getSessionMessages, listSessions } from "../api/ai/aiApi";
import { streamCourseChat, streamRecommendChat } from "../api/ai/aiStream";
import type { AIMessage, AISession } from "../dto/ai/aiDto";

export type AIChatMode = "course" | "recommend";

interface UseAIChatOptions {
    mode: AIChatMode;
    /** Required when mode === "course". */
    courseID?: number;
}

export interface UseAIChatReturn {
    sessions: AISession[];
    activeSession: AISession | null;
    messages: AIMessage[];
    /**
     * Recommended course IDs keyed by assistant message ID.
     *
     * Held client-side only: ai-service persists the reply text but not the ID
     * list, so recommendation cards disappear when a session is reloaded. The
     * reply itself still names the courses.
     */
    recommendations: Record<string, number[]>;
    streamingContent: string;
    isStreaming: boolean;
    isLoading: boolean;
    error: string | null;
    selectSession: (session: AISession) => void;
    createNewSession: () => Promise<AISession | null>;
    sendMessage: (text: string) => void;
    cancelStream: () => void;
}

/**
 * Owns AI session state and SSE streaming for both AI surfaces.
 *
 * mode="course"    → /api/ai/chat/course, RAG over the course's documents.
 * mode="recommend" → /api/ai/chat/recommend, catalog-grounded suggestions.
 */
export function useAIChat({ mode, courseID }: UseAIChatOptions): UseAIChatReturn {
    const [sessions, setSessions] = useState<AISession[]>([]);
    const [activeSession, setActiveSession] = useState<AISession | null>(null);
    const [messages, setMessages] = useState<AIMessage[]>([]);
    const [recommendations, setRecommendations] = useState<Record<string, number[]>>({});
    const [streamingContent, setStreamingContent] = useState("");
    const [isStreaming, setIsStreaming] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const abortRef = useRef<AbortController | null>(null);
    const scopedCourseID = mode === "course" ? courseID ?? null : null;

    const fetchSessions = useCallback(async (): Promise<AISession[]> => {
        const list = await listSessions({ courseID: scopedCourseID, setError });
        setSessions(list);
        return list;
    }, [scopedCourseID]);

    const fetchMessages = useCallback(async (sessionID: string) => {
        setIsLoading(true);
        const msgs = await getSessionMessages({ sessionID, setError });
        setMessages(msgs);
        setIsLoading(false);
    }, []);

    // Bootstrap: load the session list and open the most recent one.
    useEffect(() => {
        let cancelled = false;

        void (async () => {
            setIsLoading(true);
            setError(null);
            setMessages([]);
            setRecommendations({});
            setActiveSession(null);

            const list = await listSessions({ courseID: scopedCourseID, setError });
            if (cancelled) return;

            setSessions(list);
            if (list.length > 0) {
                setActiveSession(list[0]);
                const msgs = await getSessionMessages({
                    sessionID: list[0].id,
                    setError,
                });
                if (cancelled) return;
                setMessages(msgs);
            }
            setIsLoading(false);
        })();

        return () => {
            cancelled = true;
            abortRef.current?.abort();
        };
    }, [mode, scopedCourseID]);

    const selectSession = useCallback(
        (session: AISession) => {
            if (session.id === activeSession?.id) return;

            abortRef.current?.abort();
            setIsStreaming(false);
            setStreamingContent("");
            setActiveSession(session);
            void fetchMessages(session.id);
        },
        [activeSession?.id, fetchMessages]
    );

    const createNewSession = useCallback(async (): Promise<AISession | null> => {
        abortRef.current?.abort();
        setIsStreaming(false);
        setStreamingContent("");
        setIsLoading(true);
        setError(null);

        const session = await createSession({
            req: { course_id: scopedCourseID },
            setError,
        });

        if (session) {
            setSessions((prev) => [session, ...prev]);
            setActiveSession(session);
            setMessages([]);
        }
        setIsLoading(false);
        return session;
    }, [scopedCourseID]);

    const sendMessage = useCallback(
        (text: string) => {
            const trimmed = text.trim();
            if (!activeSession || isStreaming || !trimmed) return;

            const sessionID = activeSession.id;

            setMessages((prev) => [
                ...prev,
                {
                    id: `local-user-${Date.now()}`,
                    session_id: sessionID,
                    role: "user",
                    content: trimmed,
                    created_at: new Date().toISOString(),
                },
            ]);
            setStreamingContent("");
            setIsStreaming(true);
            setError(null);

            // Accumulated outside React state: onDone needs the final text, and
            // reading streamingContent there would capture a stale closure value.
            let assembled = "";
            let pendingCourseIDs: number[] = [];

            const handlers = {
                onToken: (token: string) => {
                    assembled += token;
                    setStreamingContent((prev) => prev + token);
                },
                onRecommendedCourseIds: (ids: number[]) => {
                    pendingCourseIDs = ids;
                },
                onDone: () => {
                    setIsStreaming(false);
                    setStreamingContent("");

                    if (assembled) {
                        const assistantID = `local-ai-${Date.now()}`;
                        setMessages((prev) => [
                            ...prev,
                            {
                                id: assistantID,
                                session_id: sessionID,
                                role: "assistant",
                                content: assembled,
                                created_at: new Date().toISOString(),
                            },
                        ]);

                        // Attached here, where the assistant message ID is known —
                        // the SSE frame carrying the IDs arrives before the message
                        // it belongs to exists.
                        if (pendingCourseIDs.length > 0) {
                            setRecommendations((prev) => ({
                                ...prev,
                                [assistantID]: pendingCourseIDs,
                            }));
                        }
                    }

                    // The first user message renames the session server-side.
                    void fetchSessions();
                },
                onError: (message: string) => {
                    setIsStreaming(false);
                    setStreamingContent("");
                    setError(message);
                },
            };

            abortRef.current =
                mode === "course" && courseID != null
                    ? streamCourseChat(
                          { session_id: sessionID, course_id: courseID, message: trimmed },
                          handlers
                      )
                    : streamRecommendChat(
                          { session_id: sessionID, message: trimmed },
                          handlers
                      );
        },
        [activeSession, isStreaming, mode, courseID, fetchSessions]
    );

    const cancelStream = useCallback(() => {
        abortRef.current?.abort();
        setIsStreaming(false);

        // Keep whatever was generated before the stop — the server persisted it
        // too, so discarding it here would desync the next reload.
        setStreamingContent((partial) => {
            if (partial && activeSession) {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: `local-ai-${Date.now()}`,
                        session_id: activeSession.id,
                        role: "assistant",
                        content: partial,
                        created_at: new Date().toISOString(),
                    },
                ]);
            }
            return "";
        });
    }, [activeSession]);

    return {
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
    };
}
