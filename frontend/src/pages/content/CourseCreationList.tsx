import { useEffect, useState } from "react"
import { useNavigate } from "react-router"
import { Plus } from "react-feather"
import {
    getMyCourses,
    normalizeCourse,
    updateCourse,
} from "../../api/course/courseApi"
import type {
    CourseResponse,
    CourseLevel,
    CourseStatus,
    UpdateCourseRequest,
} from "../../dto/course/courseDto"
import CourseCreationForm from "./CourseCreationForm"
import { CourseListCard } from "../../components/CourseListCard"


const STATUS_FILTERS: { label: string; value: CourseStatus | "" }[] = [
    { label: "All", value: "" },
    { label: "Published", value: "published" },
    { label: "Draft", value: "draft" },
]


export function SkeletonCard() {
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
        navigate(`/lecturer/courses/${course.id}/content`)
    }

    const handlePublish = async (course: CourseResponse) => {
        if (course.status === "published") {
            return;
        }
        const payload: UpdateCourseRequest = {
            status: "published"
        }
        
        const ok = await updateCourse(Number(course.id), payload, setError)
        if (ok) {
            setCourses(prev =>
                prev.filter(c => c.id !== course.id)
            )
            alert("Successfully published!")
        }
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
        <div>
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
                                <CourseListCard
                                    key={course.id}
                                    course={course}
                                    onEdit={() => handleEdit(course)}
                                    onPublish={() => handlePublish(course)}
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
        </div>
    )
}

export default CourseCreationList