import { BookOpen, Users, X } from "react-feather"
import { useAuthStore } from "../stores/authStore"
import { formatIDR } from "../util/fmt"
import { BUTTON_THEMES } from "../util/styles"
import { Dashboard } from "./Dashboard"
import { StarRating } from "../components/CourseItem"
import type { CourseResponse } from "../dto/course/courseDto"
import { useNavigate } from "react-router"
import { useEffect } from "react"


interface ModalProps {
    course: CourseResponse
    onClose: () => void
}

function LecturerCourseModal({ course, onClose }: ModalProps) {
    const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.currentTarget === e.target) onClose()
    }

    return (
        <div
            onClick={handleOverlayClick}
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
        >
            <div className="bg-[#1b1b1b] border-2 border-zdocker exec -it web-ao-261-postgres-master-1 psql -U payment_user -d esdemy_payment_dbinc-800 rounded-lg w-full max-w-xl overflow-hidden">
                <div className="h-44 bg-zinc-800 relative">
                    <img
                        src={course.thumbnail_url}
                        alt={course.title}
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
                    />
                    <button
                        onClick={onClose}
                        className={`absolute top-3 right-3 ${BUTTON_THEMES.icon}`}
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6 flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-4">
                        <h2 className="font-serif text-white text-xl font-semibold leading-snug">
                            {course.title}
                        </h2>
                        <p className="font-serif text-white text-lg font-semibold flex-shrink-0">
                            {formatIDR(course.price)}
                        </p>
                    </div>

                    <p className="text-zinc-400 text-sm leading-relaxed line-clamp-3">
                        {course.description}
                    </p>

                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                        <div>
                            <span className="text-zinc-500">Category</span>
                            <p className="text-white font-serif">{course.category.name}</p>
                        </div>
                        <div>
                            <span className="text-zinc-500">Level</span>
                            <p className="text-white font-serif capitalize">{course.level}</p>
                        </div>
                        <div>
                            <span className="text-zinc-500">Rating</span>
                            <div className="mt-0.5"><StarRating rating={course.rating} /></div>
                        </div>
                        <div>
                            <span className="text-zinc-500">Modules</span>
                            <p className="text-white font-serif flex items-center gap-1">
                                <BookOpen size={12} className="text-zinc-400" />
                                {course.module_count}
                            </p>
                        </div>
                        <div>
                            <span className="text-zinc-500">Instructor</span>
                            <p className="text-white font-serif">{course.lecturer_username}</p>
                        </div>
                        <div>
                            <span className="text-zinc-500">Learners</span>
                            <p className="text-white font-serif flex items-center gap-1">
                                <Users size={12} className="text-zinc-400" />
                                {course.enrollment_count.toLocaleString()}
                            </p>
                        </div>
                    </div>

                    <p className="text-xs text-zinc-500 font-serif italic">
                        As a lecturer, you have free access to all courses.
                    </p>
                </div>
            </div>
        </div>
    )
}

const LecturerDashboard = () => {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user)

    useEffect(() => {
        if (user && user.role.toLowerCase() !== "lecturer") {
            navigate("/dashboard", { replace: true });
        }
    }, [user, navigate]);

    if (!user || user.role.toLowerCase() !== "lecturer") {
        return null;
    }
    
    return (
        <div>
            <Dashboard
                greetingTitle={`Welcome, ${user?.username ?? "Lecturer"}`}
                searchPlaceholder="Search courses..."
                renderModal={(course, onClose) => (
                    <LecturerCourseModal course={course} onClose={onClose} />
                )}
            />
        </div>
    )
}

export default LecturerDashboard