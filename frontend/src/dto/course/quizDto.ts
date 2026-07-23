export interface QuizQuestionInput {
    question: string;
    option_a: string;
    option_b: string;
    option_c: string;
    option_d: string;
    correct_option: "A" | "B" | "C" | "D";
    reason: string;
}

export interface QuizQuestionResponse {
    id: number;
    question: string;
    option_a: string;
    option_b: string;
    option_c: string;
    option_d: string;
}

export interface QuizAnswer {
    question_id: number;
    selected_option: "A" | "B" | "C" | "D";
}

export interface QuizQuestionResult {
    question_id: number;
    correct: boolean;
    correct_option: "A" | "B" | "C" | "D";
    reason: string;
}

export interface QuizSubmitResponse {
    results: QuizQuestionResult[];
    passed: boolean;
}