import { useAuthStore } from "../stores/authStore"
import { type CourseResponse } from "../dto/course/courseDto"
import { BookOpen, Users, X } from "react-feather"
import { BUTTON_THEMES } from "../util/styles"
import { formatPrice } from "../util/fmt"
import { StarRating } from "../components/CourseItem"
import { Dashboard } from "./Dashboard"
import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router"
import { addToCartApi } from "../api/payment/paymentApi"
import type { AddToCartRequest } from "../dto/paymentDto"

interface ModalProps {
    course: CourseResponse
    onClose: () => void
    onAddToCart: (course: CourseResponse) => void
    showAddToCart: boolean
}

function StudentCourseModal({ course, onClose, onAddToCart, showAddToCart }: ModalProps) {
    const overlayRef = useRef<HTMLDivElement>(null)

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === overlayRef.current) onClose()
    }

    return (
        <div
            ref={overlayRef}
            onClick={handleOverlayClick}
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
        >
            <div className="bg-[#1b1b1b] border-2 border-zinc-800 rounded-lg w-full max-w-xl overflow-hidden">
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
                            {formatPrice(course.price)}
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

                    {showAddToCart && (
                        <button
                            onClick={() => onAddToCart(course)}
                            className="mt-2 w-full py-2.5 rounded-md bg-white text-black font-serif font-semibold text-sm hover:bg-zinc-200 active:scale-95 transition-all duration-200"
                        >
                            Add to cart
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}


const StudentDashboard = () => {
    const navigate = useNavigate();

    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const user = useAuthStore((state) => state.user)
    const accessToken = useAuthStore((state) => state.accessToken)

    const handleAddToCart = async (course: CourseResponse) => {
        if (loading) return;
        setLoading(true);
        try {
            if (!accessToken) {
                console.error("no access token. cannot add to cart")
                return;
            }
            const req: AddToCartRequest = { course_id: course.id }
            const response = await addToCartApi({req, accessToken, setError})
            if (response) {
                alert("Course successfully added to cart!")
                
            }
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!user) return;
        
        const role = user.role.toLowerCase();
        if (role !== "user" && role !== "student") {
            navigate("/dashboard", { replace: true });
        }
    }, [user, navigate]);

    if (!user || user.role.toLowerCase() !== "user" && user.role.toLowerCase() !== "student") {
        return null;
    }

    return (
        <div>
            <Dashboard
                greetingTitle={`Back at it, ${user?.username ?? "Pupil"}`}
                searchPlaceholder="E.g. How to split an atom..."
                renderModal={(course, onClose) => (
                    <StudentCourseModal
                        course={course} 
                        onClose={onClose} 
                        onAddToCart={handleAddToCart}
                        showAddToCart={true}
                    />
                )}
            />
            {error && (
                <p className="text-xs text-red-500 font-serif">{error}</p>
            )}
        </div>
    )
}

export default StudentDashboard;