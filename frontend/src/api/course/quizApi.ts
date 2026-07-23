import axios from "axios";
import API_BASE_URL from "../../config/api";
import authHeader from "../authHeader";
import { parseApiError } from "../../util/errorHandling";
import type { QuizAnswer, QuizQuestionInput, QuizQuestionResponse, QuizSubmitResponse } from "../../dto/course/quizDto";

export const upsertQuiz = async (
    componentID: number,
    courseID: number,
    questions: QuizQuestionInput[],
    setError: (e: string) => void
): Promise<boolean> => {
    try {
        await axios.put(
            `${API_BASE_URL}/api/courses/components/${componentID}/quiz`,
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
            `${API_BASE_URL}/api/courses/components/${componentID}/quiz`,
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
            `${API_BASE_URL}/api/courses/components/${componentID}/quiz/submit`,
            { answers },
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};