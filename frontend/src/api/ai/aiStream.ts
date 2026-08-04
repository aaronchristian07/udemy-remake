import API_BASE_URL from "../../config/api";
import { useAuthStore } from "../../stores/authStore";
import type {
    ChatCourseRequest,
    ChatRecommendRequest,
    SSEFrame,
    SSERecommendFrame,
    SSETokenFrame,
} from "../../dto/ai/aiDto";

export interface StreamHandlers {
    onToken: (token: string) => void;
    onRecommendedCourseIds?: (ids: number[]) => void;
    onDone: () => void;
    onError: (message: string) => void;
}

const streamSSE = (
    url: string,
    body: object,
    handlers: StreamHandlers
): AbortController => {
    const controller = new AbortController();
    const accessToken = useAuthStore.getState().accessToken;

    void (async () => {
        try {
            const response = await fetch(url, {
                method: "POST",
                signal: controller.signal,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify(body),
            });

            if (!response.ok || !response.body) {
                handlers.onError(await readErrorBody(response));
                return;
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";

            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                
                const frames = buffer.split("\n\n");
                buffer = frames.pop() ?? "";

                for (const frame of frames) {
                    const line = frame.trim();
                    if (!line.startsWith("data:")) continue;

                    const raw = line.replace(/^data:\s*/, "");
                    if (raw === "[DONE]") {
                        handlers.onDone();
                        return;
                    }

                    try {
                        const parsed = JSON.parse(raw) as SSEFrame;
                        if ("token" in parsed) {
                            handlers.onToken((parsed as SSETokenFrame).token);
                        } else if ("recommended_course_ids" in parsed) {
                            handlers.onRecommendedCourseIds?.(
                                (parsed as SSERecommendFrame).recommended_course_ids
                            );
                        }
                    } catch {
                        // skip
                    }
                }
            }

            handlers.onDone();
        } catch (err) {
            if ((err as Error).name === "AbortError") return;
            handlers.onError((err as Error).message);
        }
    })();

    return controller;
};

const readErrorBody = async (response: Response): Promise<string> => {
    try {
        const data = (await response.json()) as { detail?: string };
        if (data?.detail) return data.detail;
    } catch {
        
    }
    return `Request failed (${response.status})`;
};

export const streamCourseChat = (
    req: ChatCourseRequest,
    handlers: StreamHandlers
): AbortController => streamSSE(`${API_BASE_URL}/ai/chat/course`, req, handlers);

export const streamRecommendChat = (
    req: ChatRecommendRequest,
    handlers: StreamHandlers
): AbortController => streamSSE(`${API_BASE_URL}/ai/chat/recommend`, req, handlers);
