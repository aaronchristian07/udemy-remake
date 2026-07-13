import { useEffect, useState, useRef } from "react"
import { Search, X, BookOpen, Users } from "react-feather"
import { useAuthStore } from "../stores/authStore"
import { useDebounce } from "../util/useDebounce"
import {
    getTrendingCourses,
    searchCourses,
    getCategories,
    type CourseResponse,
    type CategoryResponse,
    normalizeCategory,
    normalizeCourse,
} from "../api/course.api"
import { BUTTON_THEMES } from "../util/styles"
import { formatPrice } from "../util/fmt"
import CourseCard, { StarRating } from "../components/CourseItem"
import { SkeletonCard } from "./CourseCreationList"


interface ModalProps {
    course: CourseResponse
    onClose: () => void
    onAddToCart: (course: CourseResponse) => void
    showAddToCart: boolean
}

function CourseModal({ course, onClose, onAddToCart, showAddToCart }: ModalProps) {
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
    const user = useAuthStore.getState().user

    const [categories, setCategories] = useState<CategoryResponse[]>([])
    const [activeCategory, setActiveCategory] = useState<string>("")
    const [trending, setTrending] = useState<CourseResponse[]>([])
    const [trendingLoading, setTrendingLoading] = useState(true)

    const [query, setQuery] = useState("")
    const debouncedQuery = useDebounce(query, 300)
    const [searchResults, setSearchResults] = useState<CourseResponse[]>([])
    const [searchLoading, setSearchLoading] = useState(false)

    const [selectedCourse, setSelectedCourse] = useState<CourseResponse | null>(null)
    const [error, setError] = useState("")

    useEffect(() => {
        getCategories(setError).then((data) => {
            setCategories((data as any[]).map(normalizeCategory))
        })
    }, [])

    useEffect(() => {
        setTrendingLoading(true)
        getTrendingCourses(activeCategory, setError).then((data) => {
            setTrending((data as any[]).map(normalizeCourse))
            setTrendingLoading(false)
        })
    }, [activeCategory])

    useEffect(() => {
        if (!debouncedQuery.trim()) {
            setSearchResults([])
            return
        }
        setSearchLoading(true)
        searchCourses(debouncedQuery, setError).then((data) => {
            setSearchResults(data)
            setSearchLoading(false)
        })
    }, [debouncedQuery])

    const isSearching = query.trim().length > 0
    const displayCourses = isSearching ? searchResults : trending
    const isLoading = isSearching ? searchLoading : trendingLoading
    const skeletonCount = 10

    const handleAddToCart = (course: CourseResponse) => {
        console.log("add to cart", course.id)
        setSelectedCourse(null)
    }

    return (
        <div className="bg-[#141414] h-full w-full py-10 overflow-y-auto flex flex-col items-center [scrollbar-color:_#6b7280_#141414]">
            <p className="font-serif text-white text-lg tracking-widest">COURSE CATALOG</p>
            <p className="font-serif text-white text-5xl my-5">
                Back at it, {user?.username ?? "Pupil"}
            </p>

            <div className="my-5 w-3/5 border-2 border-[#666666] rounded-lg p-3 flex items-center gap-4">
                <Search size={20} className="text-zinc-400 flex-shrink-0" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full bg-transparent focus:outline-none font-serif text-lg tracking-wide text-white placeholder:font-serif placeholder:text-lg placeholder:tracking-wide placeholder:text-zinc-500"
                    placeholder="E.g. How to split an atom..."
                />
                {query && (
                    <button
                        onClick={() => setQuery("")}
                        className={BUTTON_THEMES.icon}
                    >
                        <X size={16} />
                    </button>
                )}
            </div>

            {!isSearching && (
                <div className="flex gap-2 flex-wrap justify-center w-4/5 mb-4">
                    <button
                        onClick={() => setActiveCategory("")}
                        className={`font-serif text-sm px-4 py-1.5 rounded-full border transition-colors duration-200 ${
                            activeCategory === ""
                                ? "bg-white text-black border-white"
                                : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white"
                        }`}
                    >
                        All
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveCategory(cat.name)}
                            className={`font-serif text-sm px-4 py-1.5 rounded-full border transition-colors duration-200 ${
                                activeCategory === cat.name
                                    ? "bg-white text-black border-white"
                                    : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white"
                            }`}
                        >
                            {cat.name}
                        </button>
                    ))}
                </div>
            )}

            <div className="h-4" />

            <div className="w-4/5 mb-3">
                <p className="font-serif text-zinc-400 text-sm tracking-wide">
                    {isSearching
                        ? `Search results for "${query}"`
                        : "Top 10 trending courses"}
                </p>
            </div>

            {error && (
                <p className="font-serif text-red-500 text-sm mb-4">{error}</p>
            )}

            <div className="grid grid-flow-row grid-cols-5 gap-4 w-4/5">
                {isLoading
                    ? Array.from({ length: skeletonCount }).map((_, i) => (
                          <SkeletonCard key={i} />
                      ))
                    : displayCourses.length === 0
                    ? (
                        <div className="col-span-5 text-center py-16">
                            <p className="font-serif text-zinc-500 text-lg">
                                {isSearching ? "No results found." : "No courses available."}
                            </p>
                        </div>
                    )
                    : displayCourses.map((course) => (
                          <CourseCard
                              key={course.id}
                              course={course}
                              onClick={() => setSelectedCourse(course)}
                          />
                      ))}
            </div>

            {selectedCourse && (
                <CourseModal
                    course={selectedCourse}
                    onClose={() => setSelectedCourse(null)}
                    onAddToCart={handleAddToCart}
                    showAddToCart={true}
                />
            )}
        </div>
    )
}

export default StudentDashboard
