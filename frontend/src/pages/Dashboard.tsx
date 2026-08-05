import { useEffect, useState } from "react"
import { Search, X } from "react-feather"
import { useDebounce } from "../util/useDebounce"
import {
    getTrendingCourses,
    searchCourses,
    getCategories,
    normalizeCategory,
    normalizeCourse,
} from "../api/course/courseApi"
import type {
    CourseResponse,
    CategoryResponse,
} from "../dto/course/courseDto"
import { BUTTON_THEMES } from "../util/styles"
import CourseCard from "../components/CourseItem"
import { SkeletonCard } from "./content/CourseCreationList"

interface DashboardProps {
    greetingTitle: string
    searchPlaceholder: string
    renderModal: (course: CourseResponse, onClose: () => void) => React.ReactNode
}

export const Dashboard = ({ greetingTitle, searchPlaceholder, renderModal }: DashboardProps) => {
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
        setError("")
        searchCourses(debouncedQuery, setError).then((data) => {
            setSearchResults((data as any[]).map(normalizeCourse))
            setSearchLoading(false)
        })
    }, [debouncedQuery])

    const isSearching = query.trim().length > 0
    const displayCourses = isSearching ? searchResults : trending
    const isLoading = isSearching ? searchLoading : trendingLoading

    return (
        <div className="bg-[#141414] h-full w-full py-10 flex flex-col items-center overflow-y-auto [scrollbar-color:_#6b7280_#141414]">
            <p className="font-serif text-white text-lg tracking-widest">COURSE CATALOG</p>
            <p className="font-serif text-white text-5xl my-5">{greetingTitle}</p>

            <div className="my-5 w-3/5 border-2 border-[#666666] rounded-lg p-3 flex items-center gap-4">
                <Search size={20} className="text-zinc-400 flex-shrink-0" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full bg-transparent focus:outline-none font-serif text-lg tracking-wide text-white placeholder:font-serif placeholder:text-lg placeholder:tracking-wide placeholder:text-zinc-500"
                    placeholder={searchPlaceholder}
                />
                {query && (
                    <button onClick={() => setQuery("")} className={BUTTON_THEMES.icon}>
                        <X size={16} />
                    </button>
                )}
            </div>

            {!isSearching && (
                <div className="flex gap-2 flex-wrap justify-center w-4/5 mb-4">
                    <button
                        onClick={() => setActiveCategory("")}
                        className={`font-serif text-sm px-4 py-1.5 rounded-full border transition-colors duration-200 ${
                            activeCategory === "" ? "bg-white text-black border-white" : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white"
                        }`}
                    >
                        All
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveCategory(cat.name)}
                            className={`font-serif text-sm px-4 py-1.5 rounded-full border transition-colors duration-200 ${
                                activeCategory === cat.name ? "bg-white text-black border-white" : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white"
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
                    {isSearching ? `Search results for "${query}"` : "Top 10 trending courses"}
                </p>
            </div>

            {error && <p className="font-serif text-red-500 text-sm mb-4">{error}</p>}

            <div className="min-h-[90vh] content-start grid grid-flow-row grid-cols-5 gap-4 w-4/5">
                {isLoading
                    ? Array.from({ length: 10 }).map((_, i) => <SkeletonCard key={i} />)
                    : displayCourses.length === 0
                    ? (
                        <div className="col-span-5 text-center py-16">
                            <p className="font-serif text-zinc-500 text-lg">
                                {isSearching ? "No results found." : "No courses available."}
                            </p>
                        </div>
                    )
                    : displayCourses.map((course) => (
                          <CourseCard key={course.id} course={course} onClick={() => setSelectedCourse(course)} />
                      ))}
            </div>

            {selectedCourse && renderModal(selectedCourse, () => setSelectedCourse(null))}
        </div>
    )
}