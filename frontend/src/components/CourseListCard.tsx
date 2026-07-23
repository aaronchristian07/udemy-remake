import { Edit2, Upload } from "react-feather"
import { formatDate, formatPrice } from "../util/fmt"
import { LEVEL_BADGE } from "../util/styles"
import type { CourseResponse } from "../dto/course/courseDto"

interface CourseCardProps {
    course: CourseResponse
    onEdit: () => void
    onPublish: () => void
}

export function CourseListCard({ course, onEdit, onPublish }: CourseCardProps) {
    const isPublished = course.status === "published"

    return (
        <div className="rounded-lg bg-[#1b1b1b] border border-zinc-800 overflow-hidden flex gap-4 p-4 items-start">
            <div className="w-40 h-24 bg-zinc-800 rounded-md flex-shrink-0 overflow-hidden">
                <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
                />
            </div>

            <div className="flex flex-col flex-1 min-w-0 gap-1.5">
                <div className="flex items-start gap-3">
                    <p className="font-serif text-white font-semibold leading-snug truncate flex-1">
                        {course.title}
                    </p>
                    <span
                        className={`flex-shrink-0 text-xs font-serif px-2 py-0.5 rounded-full border ${
                            isPublished
                                ? "border-emerald-700 text-emerald-400"
                                : "border-zinc-600 text-zinc-400"
                        }`}
                    >
                        {isPublished ? "Published" : "Draft"}
                    </span>
                </div>

                <p className="text-zinc-400 text-sm line-clamp-2 leading-snug">
                    {course.description}
                </p>

                <div className="flex items-center gap-3 text-xs text-zinc-500 mt-0.5">
                    <span className={`px-2 py-0.5 rounded-full font-serif capitalize ${LEVEL_BADGE[course.level] ?? ""}`}>
                        {course.level}
                    </span>
                    <span>{course.category.name || "—"}</span>
                    <span>{formatPrice(course.price)}</span>
                    <span className="ml-auto">Created {formatDate(course.created_at)}</span>
                </div>
            </div>

            <div className="flex-shrink-0 self-center">
                <button
                    onClick={onEdit}
                    className="my-2 flex items-center gap-2 border border-zinc-700 rounded-md px-3 py-1.5 text-zinc-300 text-sm font-serif hover:border-zinc-500 hover:text-white active:scale-95 transition-all duration-200"
                    >
                    <Edit2 size={13} />
                    Edit
                </button>

                {!isPublished && <button
                    onClick={onPublish}
                    className="my-2 flex items-center gap-2 border border-zinc-700 rounded-md px-3 py-1.5 bg-white text-black text-sm font-serif hover:bg-zinc-200 active:scale-95 transition-all duration-200"
                >
                    <Upload size={13} />
                    Publish
                </button>}
            </div>
        </div>
    )
}
