import { useState } from "react"
import { CheckCircle, Loader, AlertCircle } from "react-feather"
import { markComponentComplete } from "../api/course/courseApi"

interface MarkCompleteButtonProps {
    componentID: number
    isCompleted: boolean
    onCompleted?: (componentID: number) => void
    disabled?: boolean
    disabledReason?: string
}

const MarkCompleteButton = ({
    componentID,
    isCompleted,
    onCompleted,
    disabled = false,
    disabledReason,
}: MarkCompleteButtonProps) => {
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState("")
    const [localCompleted, setLocalCompleted] = useState(isCompleted)

    const handleClick = async () => {
        if (submitting || localCompleted || disabled) return
        setSubmitting(true)
        setError("")
        const ok = await markComponentComplete(componentID, setError)
        if (ok) {
            setLocalCompleted(true)
            onCompleted?.(componentID)
        }
        setSubmitting(false)
    }

    if (localCompleted) {
        return (
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-serif">
                <CheckCircle size={16} />
                Completed
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-1.5">
            <button
                onClick={handleClick}
                disabled={disabled || submitting}
                className="flex items-center gap-2 px-4 py-2 rounded-md bg-white text-black font-serif font-semibold text-sm hover:bg-zinc-200 active:scale-95 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
            >
                {submitting
                    ? <Loader size={14} className="animate-spin" />
                    : <CheckCircle size={14} />}
                {submitting ? "Marking…" : "Mark as complete"}
            </button>

            {disabled && disabledReason && (
                <p className="flex items-center gap-1.5 text-xs text-zinc-500 font-serif">
                    <AlertCircle size={11} />
                    {disabledReason}
                </p>
            )}

            {error && (
                <p className="text-xs text-red-500 font-serif">{error}</p>
            )}
        </div>
    )
}

export default MarkCompleteButton
