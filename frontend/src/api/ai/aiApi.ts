import axios from "axios";
import API_BASE_URL from "../../config/api";
import authHeader from "../authHeader";
import { parseApiError } from "../../util/errorHandling";
import type { AIMessage, AISession, CreateSessionRequest } from "../../dto/ai/aiDto";

const parseAiError = (err: unknown): string => {
    if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        if (typeof detail === "string") return detail;
    }
    return parseApiError(err);
};

interface CreateSessionProps {
    req: CreateSessionRequest;
    setError: (error: string) => void;
}

export const createSession = async ({
    req,
    setError,
}: CreateSessionProps): Promise<AISession | null> => {
    try {
        const response = await axios.post<AISession>(
            `${API_BASE_URL}/ai/sessions`,
            req,
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseAiError(err));
        return null;
    }
};

interface ListSessionsProps {
    courseID?: number | null;
    setError: (error: string) => void;
}

export const listSessions = async ({
    courseID,
    setError,
}: ListSessionsProps): Promise<AISession[]> => {
    try {
        const response = await axios.get<AISession[]>(`${API_BASE_URL}/ai/sessions`, {
            headers: authHeader(),
            params: courseID != null ? { course_id: courseID } : undefined,
        });
        return response.data;
    } catch (err) {
        setError(parseAiError(err));
        return [];
    }
};

interface GetSessionMessagesProps {
    sessionID: string;
    setError: (error: string) => void;
}

export const getSessionMessages = async ({
    sessionID,
    setError,
}: GetSessionMessagesProps): Promise<AIMessage[]> => {
    try {
        const response = await axios.get<AIMessage[]>(
            `${API_BASE_URL}/ai/sessions/${sessionID}/messages`,
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseAiError(err));
        return [];
    }
};
