import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { ChevronDown, Plus, Upload, X } from "react-feather"
import {
    getCategories,
    createCategory,
    createCourse,
    updateCourse,
    getCourseByID,
    type CategoryResponse,
    type CourseLevel,
    type CourseStatus,
    type CreateCourseRequest,
} from "../api/course.api"
import { INPUT_THEMES, ERROR_THEMES } from "../util/styles"

function normalizeCategory(raw: any): CategoryResponse {
    return {
        id:   raw.id   ?? raw.ID   ?? 0,
        name: raw.name ?? raw.Name ?? "",
    }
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

const LEVELS: { label: string; value: CourseLevel }[] = [
    { label: "Beginner", value: "beginner" },
    { label: "Intermediate", value: "intermediate" },
    { label: "Advanced", value: "advanced" },
]


interface CategoryDropdownProps {
    categories: CategoryResponse[]
    selected: number | null
    onSelect: (id: number) => void
    onCreateNew: (name: string) => Promise<void>
    creating: boolean
}

function CategoryDropdown({
    categories,
    selected,
    onSelect,
    onCreateNew,
    creating,
}: CategoryDropdownProps) {
    const [open, setOpen] = useState(false)
    const [catQuery, setCatQuery] = useState("")
    const dropdownRef = useRef<HTMLDivElement>(null)

    const selectedName = categories.find((c) => c.id === selected)?.name ?? ""

    const filtered = categories.filter((c) =>
        c.name.toLowerCase().includes(catQuery.toLowerCase())
    )

    const showCreateNew =
        catQuery.trim().length > 0 &&
        !categories.some((c) => c.name.toLowerCase() === catQuery.trim().toLowerCase())

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        document.addEventListener("mousedown", handler)
        return () => document.removeEventListener("mousedown", handler)
    }, [])

    return (
        <div ref={dropdownRef} className="relative w-9/10">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className={`${INPUT_THEMES.text} w-full flex items-center justify-between text-left`}
            >
                <span className={selectedName ? "text-white" : "text-zinc-500 text-sm"}>
                    {selectedName || "Select a category"}
                </span>
                <ChevronDown size={16} className="text-zinc-400 flex-shrink-0" />
            </button>

            {open && (
                <div className="absolute top-full mt-1 left-0 right-0 z-20 bg-[#1b1b1b] border border-zinc-700 rounded-md shadow-xl overflow-hidden">
                    <div className="p-2 border-b border-zinc-700">
                        <input
                            autoFocus
                            type="text"
                            value={catQuery}
                            onChange={(e) => setCatQuery(e.target.value)}
                            placeholder="Search or create..."
                            className="w-full bg-transparent text-white text-sm font-serif placeholder:text-zinc-500 focus:outline-none px-2 py-1"
                        />
                    </div>
                    <div className="max-h-48 overflow-y-auto [scrollbar-color:_#6b7280_#1b1b1b]">
                        {filtered.length === 0 && !showCreateNew && (
                            <p className="text-zinc-500 text-sm font-serif px-3 py-2">No categories found.</p>
                        )}
                        {filtered.map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                    onSelect(cat.id)
                                    setCatQuery("")
                                    setOpen(false)
                                }}
                                className={`w-full text-left px-3 py-2 text-sm font-serif hover:bg-zinc-700 transition-colors ${
                                    cat.id === selected ? "text-white font-semibold" : "text-zinc-300"
                                }`}
                            >
                                {cat.name}
                            </button>
                        ))}
                        {showCreateNew && (
                            <button
                                type="button"
                                disabled={creating}
                                onClick={async () => {
                                    await onCreateNew(catQuery.trim())
                                    setCatQuery("")
                                    setOpen(false)
                                }}
                                className="w-full text-left px-3 py-2 text-sm font-serif text-zinc-400 hover:bg-zinc-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                            >
                                <Plus size={13} />
                                {creating ? "Creating…" : `Create "${catQuery.trim()}"`}
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}


interface CourseCreationFormProps {
    onSuccess?: (courseId: number) => void
    onClose?: () => void
}

const CourseCreationForm = ({ onSuccess, onClose }: CourseCreationFormProps = {}) => {
    const navigate = useNavigate()
    const { courseID } = useParams<{ courseID?: string }>()
    const isEdit = Boolean(courseID)

    const [form, setForm] = useState<FormState>(EMPTY_FORM)
    const [categories, setCategories] = useState<CategoryResponse[]>([])
    const [loadingCats, setLoadingCats] = useState(true)
    const [creatingCat, setCreatingCat] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState("")
    const [thumbnailPreview, setThumbnailPreview] = useState<string>("")

    useEffect(() => {
        getCategories(setError).then((data) => {
            setCategories((data as any[]).map(normalizeCategory))
            setLoadingCats(false)
        })
    }, [])

    useEffect(() => {
        if (!isEdit || !courseID) return
        getCourseByID(Number(courseID), setError).then((course) => {
            if (!course) return
            setForm({
                title: course.title,
                description: course.description,
                price: String(course.price),
                category_id: course.category.id,
                level: course.level,
                thumbnail_url: course.thumbnail_url,
                status: course.status as CourseStatus,
            })
            setThumbnailPreview(course.thumbnail_url)
        })
    }, [courseID, isEdit])

    const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
        setForm((prev) => ({ ...prev, [key]: value }))

    const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        const url = URL.createObjectURL(file)
        setThumbnailPreview(url)
        // TODO: upload to seaweed, get back permanent url, set thumbnail url
        set("thumbnail_url", url)
    }

    const handleCreateCategory = async (name: string) => {
        setCreatingCat(true)
        const raw = await createCategory({ name }, setError)
        if (raw) {
            const created = normalizeCategory(raw as any)
            setCategories((prev) => [...prev, created])
            set("category_id", created.id)
        }
        setCreatingCat(false)
    }

    const validate = (): string => {
        if (!form.title.trim()) return "Title is required."
        if (!form.description.trim()) return "Description is required."
        const price = Number(form.price)
        if (isNaN(price) || price < 0) return "Enter a valid price."
        if (!form.category_id) return "Select a category."
        if (!form.level) return "Select a level."
        return ""
    }

    const handleSubmit = async (status: CourseStatus) => {
        const validationError = validate()
        if (validationError) { setError(validationError); return }
        setError("")
        setSubmitting(true)

        const payload: CreateCourseRequest = {
            title: form.title.trim(),
            description: form.description.trim(),
            price: Number(form.price),
            category_id: form.category_id!,
            level: form.level as CourseLevel,
            thumbnail_url: form.thumbnail_url || undefined,
            status,
        }

        if (isEdit && courseID) {
            const ok = await updateCourse(Number(courseID), payload, setError)
            if (ok) navigate(`/lecturer/courses`)
        } else {
            const result = await createCourse(payload, setError)
            if (result) {
                if (onSuccess) {
                    onSuccess(result.course_id)
                } else {
                    navigate(`/lecturer/courses/${result.course_id}/content`)
                }
            }
        }

        setSubmitting(false)
    }

    return (
        <div className="bg-[#141414] h-full w-full py-10 overflow-y-auto flex flex-col items-center [scrollbar-color:_#6b7280_#141414]">
            <div className="w-3/5 flex flex-col gap-8">

                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="font-serif text-white text-lg tracking-widest">
                            {isEdit ? "EDIT COURSE" : "COURSE CREATION"}
                        </p>
                        <p className="font-serif text-white text-5xl mt-3">
                            {isEdit ? "Edit course details" : "Create a new course"}
                        </p>
                    </div>
                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="mt-1 flex-shrink-0 text-zinc-500 hover:text-white active:scale-90 transition-all duration-200"
                            aria-label="Close"
                        >
                            <X size={20} />
                        </button>
                    )}
                </div>

                {error && <p className={ERROR_THEMES.text}>{error}</p>}

                <div className="rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 p-8 flex flex-col gap-6">

                    <div className="flex flex-col gap-2">
                        <label className="font-serif text-white text-sm tracking-wide">
                            Course title <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={form.title}
                            onChange={(e) => set("title", e.target.value)}
                            placeholder="e.g. Advanced Go Microservices"
                            className={INPUT_THEMES.text}
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-serif text-white text-sm tracking-wide">
                            Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            value={form.description}
                            onChange={(e) => set("description", e.target.value)}
                            rows={4}
                            placeholder="What will students learn from this course?"
                            className={`${INPUT_THEMES.text} h-auto resize-none leading-relaxed`}
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-serif text-white text-sm tracking-wide">
                            Price <span className="text-red-500">*</span>
                        </label>
                        <div className="relative w-9/10">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 font-serif text-sm pointer-events-none">
                                $
                            </span>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.price}
                                onChange={(e) => set("price", e.target.value)}
                                placeholder="0.00"
                                className={`${INPUT_THEMES.text} pl-7`}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-serif text-white text-sm tracking-wide">
                            Category <span className="text-red-500">*</span>
                        </label>
                        {loadingCats ? (
                            <div className="h-8 w-9/10 bg-zinc-800 rounded-md animate-pulse" />
                        ) : (
                            <CategoryDropdown
                                categories={categories}
                                selected={form.category_id}
                                onSelect={(id) => set("category_id", id)}
                                onCreateNew={handleCreateCategory}
                                creating={creatingCat}
                            />
                        )}
                        <p className="text-xs text-zinc-500 font-serif">
                            Can't find a category? Type a new name above to create one.
                        </p>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-serif text-white text-sm tracking-wide">
                            Level <span className="text-red-500">*</span>
                        </label>
                        <div className="flex gap-3">
                            {LEVELS.map(({ label, value }) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => set("level", value)}
                                    className={`font-serif text-sm px-5 py-2 rounded-md border transition-colors duration-200 ${
                                        form.level === value
                                            ? "bg-white text-black border-white"
                                            : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white"
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="font-serif text-white text-sm tracking-wide">
                            Thumbnail
                        </label>
                        <div className="flex gap-4 items-start">
                            <div className="w-40 h-24 bg-zinc-800 rounded-md overflow-hidden flex-shrink-0 relative">
                                {thumbnailPreview ? (
                                    <>
                                        <img
                                            src={thumbnailPreview}
                                            alt="Thumbnail preview"
                                            className="w-full h-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setThumbnailPreview("")
                                                set("thumbnail_url", "")
                                            }}
                                            className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5 text-white hover:bg-black transition-colors"
                                        >
                                            <X size={12} />
                                        </button>
                                    </>
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                        <Upload size={20} />
                                    </div>
                                )}
                            </div>
                            <label className="flex items-center gap-2 border border-zinc-700 rounded-md px-4 py-2 text-zinc-300 text-sm font-serif hover:border-zinc-500 hover:text-white cursor-pointer active:scale-95 transition-all duration-200 self-center">
                                <Upload size={14} />
                                Upload image
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleThumbnailChange}
                                />
                            </label>
                        </div>
                        <p className="text-xs text-zinc-500 font-serif">
                            JPG, PNG, or WebP — recommended 1280 × 720.
                        </p>
                    </div>

                </div>

                <div className="flex gap-3 pb-10">
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSubmit("draft")}
                        className="flex-1 py-3 rounded-md border border-zinc-700 text-zinc-300 font-serif font-semibold text-sm hover:border-zinc-500 hover:text-white active:scale-95 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Saving…" : "Save as draft"}
                    </button>
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSubmit("published")}
                        className={`flex-1 py-3 rounded-md bg-white text-black font-serif font-semibold text-sm hover:bg-zinc-200 active:scale-95 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed`}
                    >
                        {submitting ? "Publishing…" : isEdit ? "Save changes" : "Publish course"}
                    </button>
                </div>

            </div>
        </div>
    )
}

export default CourseCreationForm