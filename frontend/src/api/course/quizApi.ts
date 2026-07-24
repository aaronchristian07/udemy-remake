import axios from "axios";
import API_BASE_URL from "../../config/api";
import authHeader from "../authHeader";
import { parseApiError } from "../../util/errorHandling";
import type { QuizAnswer, QuizQuestionInput, QuizQuestionResponse, QuizSubmitResponse } from "../../dto/course/quizDto";
import type { ComponentResponse, ModuleResponse } from "../../dto/course/courseDto";

export const upsertQuiz = async (
    componentID: number,
    courseID: number,
    questions: QuizQuestionInput[],
    setError: (e: string) => void
): Promise<boolean> => {
    try {
        await axios.put(
            `${API_BASE_URL}/courses/components/${componentID}/quiz`,
            { questions },
            {
                headers: authHeader(),
                params: { course_id: courseID },
            }
        );
        return true;
    } catch (err) {
        setError(parseApiError(err));
        return false;
    }
};

export const getQuiz = async (
    componentID: number,
    setError: (e: string) => void
): Promise<QuizQuestionResponse[]> => {
    try {
        const response = await axios.get<QuizQuestionResponse[]>(
            `${API_BASE_URL}/courses/components/${componentID}/quiz`,
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return [];
    }
};

export const submitQuiz = async (
    componentID: number,
    answers: QuizAnswer[],
    setError: (e: string) => void
): Promise<QuizSubmitResponse | null> => {
    try {
        const response = await axios.post<QuizSubmitResponse>(
            `${API_BASE_URL}/courses/components/${componentID}/quiz/submit`,
            { answers },
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};


export function normalizeComponent(raw: any): ComponentResponse {
    return {
        id:           raw.id           ?? raw.ID           ?? 0,
        module_id:    raw.module_id    ?? raw.ModuleID     ?? 0,
        type:         raw.type         ?? raw.Type         ?? "video",
        title:        raw.title        ?? raw.Title        ?? "",
        status:       raw.status       ?? raw.Status       ?? "empty",
        sort_order:   raw.sort_order   ?? raw.SortOrder    ?? 0,
        is_completed: raw.is_completed ?? raw.IsCompleted  ?? false,
        created_at:   raw.created_at   ?? raw.CreatedAt    ?? "",
    }
}

export function normalizeModule(raw: any): ModuleResponse {
    const comps: ComponentResponse[] = (raw.components ?? raw.Components ?? []).map(normalizeComponent)
    return {
        id:           raw.id           ?? raw.ID           ?? 0,
        course_id:    raw.course_id    ?? raw.CourseID     ?? 0,
        title:        raw.title        ?? raw.Title        ?? "",
        description:  raw.description  ?? raw.Description  ?? "",
        sort_order:   raw.sort_order   ?? raw.SortOrder    ?? 0,
        is_completed: raw.is_completed ?? raw.IsCompleted  ?? false,
        components:   comps.sort((a, b) => a.sort_order - b.sort_order),
        created_at:   raw.created_at   ?? raw.CreatedAt    ?? "",
    }
}
