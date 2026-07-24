import { Users, ArrowRight, Star } from "react-feather"
import type { CourseResponse } from "../dto/course/courseDto"
import { LEVEL_BADGE } from "../util/styles"
import { formatPrice } from "../util/fmt"

export function StarRating({ rating }: { rating: number }) {
    return (
        <span className="flex items-center gap-1 text-amber-400 text-xs">
            <Star size={11} fill="currentColor" />
            {rating.toFixed(1)}
        </span>
    )
}

interface CourseCardProps {
    course: CourseResponse
    onClick: () => void
}

const CourseCard = ({ course, onClick }: CourseCardProps) => {
    const hasThumbnail = course.thumbnail_url && course.thumbnail_url.trim() !== "";
    
    return (
        <button
            onClick={onClick}
            className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-800 bg-[#1b1b1b] text-zinc-100 text-left transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#c67c5e]/60 hover:shadow-[0_8px_30px_rgb(0,0,0,0.5)] active:scale-[0.98]"
        >
            <div className={`overflow-hidden h-36 bg-zinc-800 ${hasThumbnail ? "" : "flex items-center justify-center"}`}>
                {hasThumbnail
                    ? <img
                        src={course.thumbnail_url}
                        alt={course.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
                    />
                    : <span className="font-serif text-zinc-500 text-xs font-medium line-clamp-2">
                        {course.title}
                    </span>
                }
            </div>

            <div className="flex flex-col flex-grow p-5">
                <span className="font-serif text-xs font-semibold uppercase tracking-widest text-[#c67c5e] mb-2">
                    {course.category.name}
                </span>

                <h3 className="font-serif text-base font-medium text-white mb-3 line-clamp-2 group-hover:text-amber-100 transition-colors">
                    {course.title}
                </h3>

                <div className="mt-auto flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                        <StarRating rating={course.rating} />
                        <span className={`text-xs px-2 py-0.5 rounded-full font-serif capitalize ${LEVEL_BADGE[course.level] ?? ""}`}>
                            {course.level}
                        </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span className="font-sans font-medium tracking-wide">
                            {course.module_count} module{course.module_count !== 1 ? "s" : ""}
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Users size={12} className="text-zinc-500" />
                            {course.enrollment_count.toLocaleString()}
                        </span>
                    </div>

                    <hr className="border-zinc-800/80" />

                    <div className="flex items-center justify-between">
                        <span className="font-serif text-xl font-semibold text-white">
                            {formatPrice(course.price)}
                        </span>
                        <span className="font-sans text-xs uppercase tracking-wider text-zinc-400 group-hover:text-[#c67c5e] transition-colors flex items-center gap-1">
                            Explore
                            <ArrowRight size={13} />
                        </span>
                    </div>
                </div>
            </div>
        </button>
    )
}

export default CourseCard