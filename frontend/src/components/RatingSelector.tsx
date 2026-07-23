import { useState } from "react"
import { Star, Loader } from "react-feather"
import { rateCourse } from "../api/course/courseApi"

interface RatingSelectorProps {
    courseID: number
    initialRating?: number
    onRated?: (stars: number) => void
}

const RatingSelector = ({ courseID, initialRating = 0, onRated }: RatingSelectorProps) => {
    const [rating, setRating] = useState(initialRating)
    const [hovered, setHovered] = useState<number | null>(null)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState("")

    const handleClick = async (stars: number) => {
        if (submitting || stars === rating) return
        setSubmitting(true)
        setError("")
        const previous = rating
        setRating(stars)
        const ok = await rateCourse(courseID, stars, setError)
        if (!ok) {
            setRating(previous)
        } else {
            onRated?.(stars)
        }
        setSubmitting(false)
    }

    const displayValue = hovered ?? rating

    return (
        <div className="flex flex-col gap-1">
            <div
                className="flex items-center gap-1"
                onMouseLeave={() => setHovered(null)}
            >
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        type="button"
                        disabled={submitting}
                        onClick={() => handleClick(star)}
                        onMouseEnter={() => setHovered(star)}
                        className="text-amber-400 active:scale-90 transition-transform duration-150 disabled:cursor-wait"
                        title={`Rate ${star} star${star !== 1 ? "s" : ""}`}
                    >
                        <Star
                            size={18}
                            fill={star <= displayValue ? "currentColor" : "none"}
                            className="transition-colors duration-150"
                        />
                    </button>
                ))}
                {submitting && (
                    <Loader size={13} className="text-zinc-500 animate-spin ml-1" />
                )}
                {rating > 0 && !submitting && (
                    <span className="text-xs text-zinc-500 font-serif ml-1">
                        Your rating: {rating}
                    </span>
                )}
            </div>
            {error && (
                <p className="text-xs text-red-500 font-serif">{error}</p>
            )}
        </div>
    )
}

export default RatingSelector
