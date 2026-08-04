// Mirrors app/domain/schemas.py in services/ai-service.

export type AIRole = "user" | "assistant";

export interface AISession {
    id: string;
    user_id: number;
    course_id: number | null; // null = general recommendation assistant
    title: string;
    created_at: string; // ISO 8601
}

export interface AIMessage {
    id: string;
    session_id: string;
    role: AIRole;
    content: string;
    created_at: string;
}

// ─── Request bodies ──────────────────────────────────────────────────────────

export interface CreateSessionRequest {
    course_id?: number | null;
}

export interface ChatCourseRequest {
    session_id: string;
    course_id: number;
    message: string;
}

export interface ChatRecommendRequest {
    session_id: string;
    message: string;
}

// ─── SSE frames ──────────────────────────────────────────────────────────────

/** Emitted repeatedly while the model generates. */
export interface SSETokenFrame {
    token: string;
}

/**
 * Emitted once on /chat/recommend, immediately before [DONE].
 * IDs are validated against the live catalog server-side, so anything arriving
 * here is guaranteed to be a real, published course.
 */
export interface SSERecommendFrame {
    recommended_course_ids: number[];
}

export type SSEFrame = SSETokenFrame | SSERecommendFrame;
