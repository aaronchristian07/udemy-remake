import { useEffect, useState } from "react"
import { useNavigate } from "react-router"
import { BookOpen } from "react-feather"
import { getEnrolledCourses } from "../../api/course/courseApi"
import type {
    CourseProgressResponse,
    EnrolledStatus,
} from "../../dto/course/courseDto"
import { LEVEL_BADGE } from "../../util/styles"

const STATUS_FILTERS: { label: string; value: EnrolledStatus | "" }[] = [
    { label: "All", value: "" },
    { label: "Not Started", value: "not_started" },
    { label: "In Progress", value: "in_progress" },
    { label: "Completed", value: "completed" },
]

function ProgressBar({ percent }: { percent: number }) {
    return (
        <div className="w-full h-1.5 bg-zinc-700 rounded-full overflow-hidden">
            <div
                className="h-full bg-white rounded-full transition-all duration-500"
                style={{ width: `${percent}%` }}
            />
        </div>
    )
}


function SkeletonCard() {
    return (
        <div className="rounded-lg bg-[#1b1b1b] border border-zinc-800 overflow-hidden animate-pulse flex gap-4 p-4">
            <div className="w-32 h-20 bg-zinc-800 rounded-md flex-shrink-0" />
            <div className="flex flex-col gap-2 flex-1">
                <div className="h-4 bg-zinc-700 rounded w-3/4" />
                <div className="h-3 bg-zinc-700 rounded w-full" />
                <div className="h-3 bg-zinc-700 rounded w-1/2" />
                <div className="h-1.5 bg-zinc-700 rounded-full w-full mt-2" />
            </div>
        </div>
    )
}


interface CourseRowProps {
    course: CourseProgressResponse
    onClick: () => void
}

function CourseRow({ course, onClick }: CourseRowProps) {
    const isCompleted = course.progress_percent === 100

    return (
        <button
            onClick={onClick}
            className="w-full rounded-lg bg-[#1b1b1b] border border-zinc-800 overflow-hidden text-left hover:border-zinc-600 transition-colors duration-200 active:scale-[0.99] transition-transform flex gap-4 p-4 items-start"
        >
            <div className="w-36 h-24 bg-zinc-800 rounded-md flex-shrink-0 overflow-hidden">
                <img
                    src={course.thumbnail_url}
                    alt={course.title}
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
                />
            </div>

            <div className="flex flex-col flex-1 min-w-0 gap-1.5">
                <div className="flex items-start justify-between gap-2">
                    <p className="font-serif text-white font-semibold leading-snug truncate">
                        {course.title}
                    </p>
                    {isCompleted && (
                        <span className="flex-shrink-0 text-xs font-serif px-2 py-0.5 rounded-full bg-emerald-900/60 text-emerald-300">
                            Completed
                        </span>
                    )}
                </div>

                <p className="text-zinc-400 text-sm line-clamp-2 leading-snug">
                    {course.description}
                </p>

                <div className="flex items-center gap-3 text-xs text-zinc-500 mt-0.5">
                    <span className={`px-2 py-0.5 rounded-full font-serif capitalize ${LEVEL_BADGE[course.level] ?? ""}`}>
                        {course.level}
                    </span>
                    <span className="flex items-center gap-1">
                        <BookOpen size={11} />
                        {course.module_count} module{course.module_count !== 1 ? "s" : ""}
                    </span>
                    <span>{course.category.name}</span>
                </div>

                <div className="mt-2 flex flex-col gap-1">
                    <ProgressBar percent={course.progress_percent} />
                    <p className="text-xs text-zinc-500 font-serif">
                        {course.progress_percent.toFixed(2)}% complete
                        {" · "}
                        {course.completed_components}/{course.total_components} components
                    </p>
                </div>
            </div>
        </button>
    )
}


const MyCoursesPage = () => {
    const navigate = useNavigate()

    const [activeFilter, setActiveFilter] = useState<EnrolledStatus | "">("")
    const [courses, setCourses] = useState<CourseProgressResponse[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    useEffect(() => {
        setLoading(true)
        getEnrolledCourses(activeFilter, setError).then((data) => {
            setCourses(data)
            setLoading(false)
        })
    }, [activeFilter])

    return (
        <div>
            <div className="bg-[#141414] h-full w-full py-10 flex flex-col items-center overflow-y-auto [scrollbar-color:_#6b7280_#141414]">
                <div className="w-4/5 flex flex-col gap-6">

                    <div>
                        <p className="font-serif text-white text-lg tracking-widest">MY LEARNING</p>
                        <p className="font-serif text-white text-5xl mt-3">Your courses</p>
                    </div>

                    <div className="flex gap-2">
                        {STATUS_FILTERS.map((f) => (
                            <button
                            key={f.value}
                            onClick={() => setActiveFilter(f.value)}
                            className={`font-serif text-sm px-4 py-1.5 rounded-full border transition-colors duration-200 ${
                                activeFilter === f.value
                                ? "bg-white text-black border-white"
                                : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white"
                            }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    <hr className="border-zinc-800" />

                    {error && (
                        <p className="font-serif text-red-500 text-sm">{error}</p>
                    )}

                    <div className="flex flex-col gap-3">
                        {loading
                            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
                            : courses.length === 0
                            ? (
                                <div className="text-center py-20">
                                    <p className="font-serif text-zinc-500 text-xl">No courses here yet.</p>
                                    <p className="font-serif text-zinc-600 text-sm mt-2">
                                        {activeFilter
                                            ? "Try a different filter."
                                            : "Head to the dashboard to find your next course."}
                                    </p>
                                </div>
                            )
                            : courses.map((course) => (
                                <CourseRow
                                key={course.id}
                                course={course}
                                onClick={() => navigate(`/courses/${course.id}`)}
                                />
                            ))}
                    </div>

                </div>
            </div>
        </div>
    )
}

export default MyCoursesPage
