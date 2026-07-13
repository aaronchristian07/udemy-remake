import { useEffect, useState } from "react"
import { useNavigate } from "react-router"
import { Plus, Edit2 } from "react-feather"
import {
    getMyCourses,
    normalizeCourse,
    type CourseLevel,
    type CourseResponse,
    type CourseStatus,
} from "../api/course.api"
import CourseCreationForm from "./CourseCreationForm"

const STATUS_FILTERS: { label: string; value: CourseStatus | "" }[] = [
    { label: "All", value: "" },
    { label: "Published", value: "published" },
    { label: "Draft", value: "draft" },
]

const LEVEL_BADGE: Record<string, string> = {
    beginner: "bg-emerald-900/60 text-emerald-300",
    intermediate: "bg-amber-900/60 text-amber-300",
    advanced: "bg-red-900/60 text-red-300",
}

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    })
}

function formatPrice(price: number) {
    return `$${price.toLocaleString("en-US", { minimumFractionDigits: 2 })}`
}


function SkeletonCard() {
    return (
        <div className="rounded-lg bg-[#1b1b1b] border border-zinc-800 overflow-hidden animate-pulse flex gap-4 p-4">
            <div className="w-40 h-24 bg-zinc-800 rounded-md flex-shrink-0" />
            <div className="flex flex-col gap-2 flex-1">
                <div className="h-4 bg-zinc-700 rounded w-2/3" />
                <div className="h-3 bg-zinc-700 rounded w-full" />
                <div className="h-3 bg-zinc-700 rounded w-1/3" />
            </div>
        </div>
    )
}


interface CourseCardProps {
    course: CourseResponse
    onEdit: () => void
}

function CourseCard({ course, onEdit }: CourseCardProps) {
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
                    className="flex items-center gap-2 border border-zinc-700 rounded-md px-3 py-1.5 text-zinc-300 text-sm font-serif hover:border-zinc-500 hover:text-white active:scale-95 transition-all duration-200"
                >
                    <Edit2 size={13} />
                    Edit
                </button>
            </div>
        </div>
    )
}

interface FormState {
    title: string
    description: string
    price: string
    category_id: number | null
    level: CourseLevel | ""
    thumbnail_url: string
    status: CourseStatus
}

const EMPTY_FORM: FormState = {
    title: "",
    description: "",
    price: "",
    category_id: null,
    level: "",
    thumbnail_url: "",
    status: "draft",
}

const CourseCreationList = () => {
    const navigate = useNavigate()

    const [form, setForm] = useState<FormState>(EMPTY_FORM)
    const [showDrawer, setShowDrawer] = useState(false)
    const [activeFilter, setActiveFilter] = useState<CourseStatus | "">("")
    const [courses, setCourses] = useState<CourseResponse[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    useEffect(() => {
        setLoading(true)
        getMyCourses(activeFilter, setError).then((data) => {
            setCourses((data as any[]).map(normalizeCourse))
            setLoading(false)
        })
    }, [activeFilter])

    const handleEdit = (course: CourseResponse) => {
        if (course.status === "published") {
            const confirmed = window.confirm(
                "This course is live. Any changes will be immediately visible to enrolled students. Continue?"
            )
            if (!confirmed) return
        }
        navigate(`/lecturer/courses/${course.id}/edit`)
    }

    // const handleCourseCreated = (courseId: number) => {
    const handleCourseCreated = () => {
        setShowDrawer(false)
        setLoading(true)
        getMyCourses(activeFilter, setError).then((data) => {
            setCourses((data as any[]).map(normalizeCourse))
            setLoading(false)
        })
    }

    return (
        <div className="relative bg-[#141414] h-full w-full py-10 overflow-y-auto flex flex-col items-center [scrollbar-color:_#6b7280_#141414]">
            <div className="w-4/5 flex flex-col gap-6">

                <div className="flex items-start justify-between">
                    <div>
                        <p className="font-serif text-white text-lg tracking-widest">COURSE CREATION</p>
                        <p className="font-serif text-white text-5xl mt-3">Your courses</p>
                    </div>

                    <button
                        onClick={() => setShowDrawer(true)}
                        className="flex items-center gap-2 mt-auto mb-1 px-4 py-2.5 rounded-md bg-white text-black font-serif font-semibold text-sm hover:bg-zinc-200 active:scale-95 transition-all duration-200"
                    >
                        <Plus size={16} />
                        Create course
                    </button>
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
                        ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
                        : courses.length === 0
                        ? (
                            <div className="text-center py-20">
                                <p className="font-serif text-zinc-500 text-xl">No courses here yet.</p>
                                <p className="font-serif text-zinc-600 text-sm mt-2">
                                    {activeFilter
                                        ? "Try a different filter."
                                        : "Create your first course to get started."}
                                </p>
                            </div>
                        )
                        : courses.map((course) => (
                              <CourseCard
                                  key={course.id}
                                  course={course}
                                  onEdit={() => handleEdit(course)}
                              />
                          ))}
                </div>

            </div>

            <div
                onClick={() => setShowDrawer(false)}
                className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 ease-in-out ${
                    showDrawer ? "opacity-100" : "opacity-0 pointer-events-none"
                }`}
            />

            <div
                className={`fixed right-0 top-0 h-full w-[80%] min-w-[480px] bg-[#141414] border-l border-zinc-800 z-50 overflow-y-auto [scrollbar-color:_#6b7280_#141414] transition-transform duration-300 ease-in-out ${
                    showDrawer ? "translate-x-0" : "translate-x-full"
                }`}
            >
                {showDrawer && (
                    <CourseCreationForm
                        form={form}
                        setForm={setForm}
                        onSuccess={handleCourseCreated}
                        onClose={() => setShowDrawer(false)}
                    />
                )}
            </div>
        </div>
    )
}

export default CourseCreationList