import { useEffect, useState } from "react"
import { CheckCircle, XCircle, Loader, AlertCircle, RotateCcw } from "react-feather"
import { ERROR_THEMES } from "../util/styles"
import { getQuiz, submitQuiz } from "../api/course/quizApi"
import type { QuizAnswer, QuizQuestionResponse, QuizSubmitResponse } from "../dto/course/quizDto"

interface QuizViewerProps {
    componentID: number
    isCompleted: boolean
    previewMode: boolean
    onCompleted?: (componentID: number) => void
}

// const QuizViewer = ({ componentID, isCompleted, previewMode, onCompleted }: QuizViewerProps) => {
const QuizViewer = ({ componentID, previewMode, onCompleted }: QuizViewerProps) => {
    const [questions, setQuestions] = useState<QuizQuestionResponse[]>([])
    const [answers, setAnswers] = useState<Record<number, "A" | "B" | "C" | "D">>({})
    const [submitResponse, setSubmitResponse] = useState<QuizSubmitResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState("")

    useEffect(() => {
        setLoading(true)
        setSubmitResponse(null)
        setAnswers({})
        setError("")
        getQuiz(componentID, setError)
            .then(setQuestions)
            .finally(() => setLoading(false))
    }, [componentID])

    const allAnswered = questions.length > 0 && questions.every((q) => answers[q.id] !== undefined)

    const handleSelect = (questionId: number, letter: "A" | "B" | "C" | "D") => {
        if (submitResponse) return
        setAnswers((prev) => ({ ...prev, [questionId]: letter }))
    }

    const handleSubmit = async () => {
        if (!allAnswered || previewMode) return
        setSubmitting(true)
        setError("")
        const payload: QuizAnswer[] = questions.map((q) => ({
            question_id: q.id,
            selected_option: answers[q.id] as "A" | "B" | "C" | "D",
        }))
        const response = await submitQuiz(componentID, payload, setError)
        if (response) {
            setSubmitResponse(response)
            if (response.passed) onCompleted?.(componentID)
        }
        setSubmitting(false)
    }

    const handleRetake = () => {
        setSubmitResponse(null)
        setAnswers({})
        setError("")
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader size={24} className="text-zinc-500 animate-spin" />
            </div>
        )
    }

    if (error && questions.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-2">
                <AlertCircle size={24} className="text-red-500" />
                <p className="text-sm text-zinc-400 font-serif">{error}</p>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-5 max-w-2xl pb-8">
            {previewMode && (
                <div className="flex items-center gap-2 p-3 bg-zinc-800/60 border border-zinc-700 rounded-lg">
                    <AlertCircle size={14} className="text-zinc-400 flex-shrink-0" />
                    <p className="text-xs text-zinc-400 font-serif">
                        Preview mode — quiz submission is disabled.
                    </p>
                </div>
            )}

            {submitResponse && (
                <div
                    className={`flex items-center gap-3 p-4 rounded-lg border ${
                        submitResponse.passed
                            ? "bg-emerald-900/20 border-emerald-800"
                            : "bg-red-900/20 border-red-800"
                    }`}
                >
                    {submitResponse.passed
                        ? <CheckCircle size={20} className="text-emerald-400 flex-shrink-0" />
                        : <XCircle size={20} className="text-red-400 flex-shrink-0" />}
                    <div className="flex-1">
                        <p className="font-serif text-white text-sm font-semibold">
                            {submitResponse.passed ? "Quiz passed" : "Not quite — some answers were incorrect"}
                        </p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                            {submitResponse.passed
                                ? "This component is now marked complete."
                                : "Every question must be answered correctly to pass. Review the explanations below and retake when ready."}
                        </p>
                    </div>
                    {!submitResponse.passed && (
                        <button
                            onClick={handleRetake}
                            className="flex items-center gap-1.5 text-xs font-serif text-zinc-300 hover:text-white border border-zinc-700 hover:border-zinc-500 rounded-md px-3 py-1.5 transition-all duration-200 flex-shrink-0"
                        >
                            <RotateCcw size={12} />
                            Retake
                        </button>
                    )}
                </div>
            )}

            {error && <p className={ERROR_THEMES.text}>{error}</p>}

            {questions.map((q, idx) => {
                const questionResult = submitResponse?.results.find((r) => r.question_id === q.id)
                const selected = answers[q.id]

                return (
                    <div
                        key={q.id}
                        className="rounded-lg bg-[#1b1b1b] border border-zinc-800 p-5 flex flex-col gap-3"
                    >
                        <p className="font-serif text-white text-sm font-semibold">
                            {idx + 1}. {q.question}
                        </p>

                        <div className="flex flex-col gap-2">
                            {(["A", "B", "C", "D"] as const).map((letter) => {
                                const opt = q[`option_${letter.toLowerCase()}` as keyof typeof q] as string
                                const isSelected = selected === letter
                                const isCorrectAnswer = questionResult?.correct_option === letter
                                const showResult = Boolean(questionResult)

                                let stateClass = "border-zinc-700 hover:border-zinc-500"
                                if (showResult && isCorrectAnswer) {
                                    stateClass = "border-emerald-600 bg-emerald-900/20"
                                } else if (showResult && isSelected && !isCorrectAnswer) {
                                    stateClass = "border-red-600 bg-red-900/20"
                                } else if (!showResult && isSelected) {
                                    stateClass = "border-white bg-zinc-800"
                                }

                                return (
                                    <button
                                        key={letter}
                                        onClick={() => handleSelect(q.id, letter)}
                                        disabled={Boolean(submitResponse) || previewMode}
                                        className={`flex items-center gap-3 text-left px-3 py-2.5 rounded-md border text-sm font-serif text-zinc-200 transition-colors duration-150 disabled:cursor-default ${stateClass}`}
                                    >
                                        <span className="w-5 h-5 rounded-full border border-zinc-600 flex items-center justify-center text-xs flex-shrink-0">
                                            {letter}
                                        </span>
                                        <span className="flex-1">{opt}</span>
                                        {showResult && isCorrectAnswer && (
                                            <CheckCircle size={14} className="text-emerald-400 flex-shrink-0" />
                                        )}
                                        {showResult && isSelected && !isCorrectAnswer && (
                                            <XCircle size={14} className="text-red-400 flex-shrink-0" />
                                        )}
                                    </button>
                                )
                            })}
                        </div>

                        {questionResult && (
                            <div className="mt-1 p-3 bg-zinc-800/60 rounded-md">
                                <p className="text-xs text-zinc-400 font-serif leading-relaxed">
                                    <span className="text-zinc-300 font-semibold">Explanation: </span>
                                    {questionResult.reason}
                                </p>
                            </div>
                        )}
                    </div>
                )
            })}

            {!submitResponse && !previewMode && (
                <button
                    onClick={handleSubmit}
                    disabled={!allAnswered || submitting}
                    className="self-start flex items-center gap-2 px-5 py-2.5 rounded-md bg-white text-black font-serif font-semibold text-sm hover:bg-zinc-200 active:scale-95 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    {submitting ? "Submitting…" : "Submit quiz"}
                </button>
            )}
        </div>
    )
}

export default QuizViewer