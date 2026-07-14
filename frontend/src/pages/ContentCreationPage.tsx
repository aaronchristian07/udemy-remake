import { useEffect, useState, useCallback } from "react"
import { useNavigate, useParams } from "react-router"
import {
    ChevronUp, Plus, ChevronDown, ChevronRight,
    Video, FileText, HelpCircle, Eye, Loader, CheckCircle,
    AlertCircle, X, Save, BookOpen,
} from "react-feather"
import axios from "axios"
import { useAuthStore } from "../stores/authStore"
import {
    getCourseByID,
    createModule,
    updateModule,
    reorderModules,
    createComponent,
    type ModuleResponse,
    type ComponentResponse,
    type ComponentType,
    type ComponentStatus,
    normalizeModule,
} from "../api/course.api"
import { INPUT_THEMES, ERROR_THEMES, BUTTON_THEMES } from "../util/styles"
import { parseApiError } from "../util/errorHandling"


const API_BASE = import.meta.env.VITE_API_BASE_URL

function authHeader() {
    const token = useAuthStore.getState().accessToken
    return { Authorization: `Bearer ${token}` }
}

async function uploadVideo(
    courseID: number,
    componentID: number,
    file: File,
    onProgress: (pct: number) => void,
    setError: (e: string) => void
): Promise<boolean> {
    try {
        const form = new FormData()
        form.append("file", file)
        await axios.post(
            `${API_BASE}/api/courses/${courseID}/components/${componentID}/video`,
            form,
            {
                headers: { ...authHeader(), "Content-Type": "multipart/form-data" },
                onUploadProgress: (e) => {
                    if (e.total) onProgress(Math.round((e.loaded / e.total) * 100))
                },
            }
        )
        return true
    } catch (err) {
        setError(parseApiError(err))
        return false
    }
}

async function uploadDocument(
    componentID: number,
    file: File,
    setError: (e: string) => void
): Promise<boolean> {
    try {
        const form = new FormData()
        form.append("file", file)
        await axios.post(
            `${API_BASE}/api/courses/components/${componentID}/document`,
            form,
            { headers: { ...authHeader(), "Content-Type": "multipart/form-data" } }
        )
        return true
    } catch (err) {
        setError(parseApiError(err))
        return false
    }
}

async function pollVideoStatus(componentID: number): Promise<ComponentStatus> {
    try {
        const res = await axios.get(
            `${API_BASE}/api/courses/components/${componentID}/status`,
            { headers: authHeader() }
        )
        const raw = res.data as any
        const s: string = raw.status ?? raw.Status ?? "empty"
        if (s === "ready") return "ready"
        if (s === "failed") return "empty"
        return "processing"
    } catch {
        return "processing"
    }
}


interface QuizQuestion {
    id?: number
    question: string
    options: [string, string, string, string]
    correct_option: number
    reason: string
}

const BLANK_QUESTION = (): QuizQuestion => ({
    question: "",
    options: ["", "", "", ""],
    correct_option: 0,
    reason: "",
})

async function fetchQuizQuestions(
    componentID: number
): Promise<QuizQuestion[]> {
    try {
        const res = await axios.get(
            `${API_BASE}/api/courses/components/${componentID}/quiz`,
            { headers: authHeader() }
        )
        const raw = res.data as any
        const arr: any[] = raw.questions ?? raw.Questions ?? []
        return arr.map((q: any) => ({
            id:             q.id            ?? q.ID            ?? undefined,
            question:       q.question      ?? q.Question      ?? "",
            options:        q.options       ?? q.Options       ?? ["", "", "", ""],
            correct_option: q.correct_option ?? q.CorrectOption ?? 0,
            reason:         q.reason        ?? q.Reason        ?? "",
        }))
    } catch {
        return []
    }
}

async function saveQuiz(
    componentID: number,
    questions: QuizQuestion[],
    setError: (e: string) => void
): Promise<boolean> {
    try {
        await axios.put(
            `${API_BASE}/api/courses/components/${componentID}/quiz`,
            { questions },
            { headers: authHeader() }
        )
        return true
    } catch (err) {
        setError(parseApiError(err))
        return false
    }
}


const COMPONENT_ICON: Record<ComponentType, React.ReactNode> = {
    video:    <Video size={12} />,
    document: <FileText size={12} />,
    quiz:     <HelpCircle size={12} />,
}

const STATUS_DOT: Record<ComponentStatus, React.ReactNode> = {
    empty:      <span className="w-2 h-2 rounded-full bg-zinc-600 flex-shrink-0" />,
    processing: <Loader size={11} className="text-amber-400 animate-spin flex-shrink-0" />,
    ready:      <CheckCircle size={11} className="text-emerald-400 flex-shrink-0" />,
}


interface ComponentItemProps {
    component: ComponentResponse
    isSelected: boolean
    onClick: () => void
}

function ComponentItem({ component, isSelected, onClick }: ComponentItemProps) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-2 px-3 py-2 rounded-md text-left w-full transition-colors duration-150 ${
                isSelected
                    ? "bg-zinc-700 text-white"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            }`}
        >
            <span className="text-zinc-500 flex-shrink-0">{COMPONENT_ICON[component.type]}</span>
            <span className="flex-1 text-xs font-serif truncate">{component.title}</span>
            {STATUS_DOT[component.status]}
        </button>
    )
}


interface AddComponentFormProps {
    onAdd: (type: ComponentType, title: string) => void
    onCancel: () => void
}

function AddComponentForm({ onAdd, onCancel }: AddComponentFormProps) {
    const [type, setType] = useState<ComponentType | null>(null)
    const [title, setTitle] = useState("")

    const TYPES: { value: ComponentType; label: string }[] = [
        { value: "video",    label: "Video" },
        { value: "document", label: "Document" },
        { value: "quiz",     label: "Quiz" },
    ]

    if (!type) {
        return (
            <div className="flex flex-col gap-1 p-2 bg-[#1b1b1b] rounded-lg border border-zinc-700 mt-1">
                <p className="text-xs text-zinc-500 font-serif px-1 mb-0.5">Choose type</p>
                {TYPES.map((t) => (
                    <button
                        key={t.value}
                        onClick={() => { setType(t.value); setTitle(`Untitled ${t.label}`) }}
                        className="flex items-center gap-2 text-xs font-serif text-zinc-300 hover:text-white px-2 py-1.5 rounded hover:bg-zinc-700 transition-colors capitalize"
                    >
                        <span className="text-zinc-500">{COMPONENT_ICON[t.value]}</span>
                        {t.label}
                    </button>
                ))}
                <button onClick={onCancel} className="text-xs text-zinc-600 hover:text-zinc-400 px-2 py-1 mt-0.5 text-left transition-colors">
                    Cancel
                </button>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-2 p-2 bg-[#1b1b1b] rounded-lg border border-zinc-700 mt-1">
            <input
                autoFocus
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Component title"
                onKeyDown={(e) => { if (e.key === "Enter" && title.trim()) onAdd(type, title.trim()) }}
                className="text-xs font-serif bg-zinc-800 text-white rounded px-2 py-1.5 focus:outline-none placeholder:text-zinc-600 w-full border border-zinc-700"
            />
            <div className="flex gap-1.5">
                <button
                    onClick={() => title.trim() && onAdd(type, title.trim())}
                    disabled={!title.trim()}
                    className="text-xs font-serif px-3 py-1.5 bg-white text-black rounded-md disabled:opacity-40 hover:bg-zinc-200 active:scale-95 transition-all"
                >
                    Add
                </button>
                <button onClick={onCancel} className="text-xs font-serif px-2 py-1.5 text-zinc-500 hover:text-white transition-colors">
                    Cancel
                </button>
            </div>
        </div>
    )
}


interface ModuleItemProps {
    module: ModuleResponse
    isFirst: boolean
    isLast: boolean
    isMoving: boolean
    isSelected: boolean
    isExpanded: boolean
    selectedComponentId: number | null
    addingComponentToModuleId: number | null
    onMoveUp: () => void
    onMoveDown: () => void
    onSelect: () => void
    onToggleExpand: () => void
    onSelectComponent: (id: number) => void
    onSetAddingComponent: (id: number | null) => void
    onAddComponent: (moduleId: number, type: ComponentType, title: string) => void
}

function ModuleItem({
    module,
    isFirst,
    isLast,
    isMoving,
    isSelected,
    isExpanded,
    selectedComponentId,
    addingComponentToModuleId,
    onMoveUp,
    onMoveDown,
    onSelect,
    onToggleExpand,
    onSelectComponent,
    onSetAddingComponent,
    onAddComponent,
}: ModuleItemProps) {
    const components = module.components ?? []

    return (
        <div
            className={`flex flex-col rounded-lg transition-all duration-300 ${
                isMoving ? "ring-1 ring-zinc-500 bg-zinc-700/30" : ""
            }`}
        >
            {/* module row */}
            <div
                className={`flex items-center gap-1.5 rounded-lg px-2 py-2 group transition-colors duration-150 ${
                    isSelected ? "bg-zinc-700" : "hover:bg-zinc-800"
                }`}
            >
                {/* up/down reorder buttons — visible on group hover */}
                <div className="flex flex-col opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex-shrink-0">
                    <button
                        onClick={onMoveUp}
                        disabled={isFirst}
                        className="text-zinc-500 hover:text-zinc-200 disabled:opacity-20 disabled:cursor-not-allowed active:scale-90 transition-all duration-150"
                        title="Move up"
                        tabIndex={-1}
                    >
                        <ChevronUp size={12} />
                    </button>
                    <button
                        onClick={onMoveDown}
                        disabled={isLast}
                        className="text-zinc-500 hover:text-zinc-200 disabled:opacity-20 disabled:cursor-not-allowed active:scale-90 transition-all duration-150"
                        title="Move down"
                        tabIndex={-1}
                    >
                        <ChevronDown size={12} />
                    </button>
                </div>

                {/* expand toggle */}
                <button
                    onClick={onToggleExpand}
                    className="text-zinc-500 hover:text-zinc-300 flex-shrink-0 transition-colors"
                >
                    {isExpanded
                        ? <ChevronDown size={13} />
                        : <ChevronRight size={13} />}
                </button>

                {/* module title — click to select in right panel */}
                <button
                    onClick={onSelect}
                    className={`flex-1 text-left text-sm font-serif truncate transition-colors ${
                        isSelected ? "text-white font-semibold" : "text-zinc-300 hover:text-white"
                    }`}
                >
                    {module.title || "Untitled Module"}
                </button>

                {/* add component */}
                <button
                    onClick={() => {
                        if (!isExpanded) onToggleExpand()
                        onSetAddingComponent(module.id)
                    }}
                    className={`${BUTTON_THEMES.icon} opacity-0 group-hover:opacity-100 flex-shrink-0`}
                    title="Add component"
                >
                    <Plus size={13} />
                </button>
            </div>

            {/* component list + add form */}
            {isExpanded && (
                <div className="ml-7 flex flex-col gap-0.5 mt-0.5">
                    {components.map((comp) => (
                        <ComponentItem
                            key={comp.id}
                            component={comp}
                            isSelected={selectedComponentId === comp.id}
                            onClick={() => onSelectComponent(comp.id)}
                        />
                    ))}

                    {components.length === 0 && addingComponentToModuleId !== module.id && (
                        <p className="text-xs text-zinc-600 font-serif px-3 py-1.5 italic">No components yet</p>
                    )}

                    {addingComponentToModuleId === module.id && (
                        <AddComponentForm
                            onAdd={(type, title) => onAddComponent(module.id, type, title)}
                            onCancel={() => onSetAddingComponent(null)}
                        />
                    )}
                </div>
            )}
        </div>
    )
}


interface AddModuleFormProps {
    onAdd: (title: string, description: string) => Promise<void>
    onCancel: () => void
}

function AddModuleForm({ onAdd, onCancel }: AddModuleFormProps) {
    const [title, setTitle] = useState("")
    const [desc, setDesc] = useState("")
    const [saving, setSaving] = useState(false)

    const handleSave = async () => {
        if (!title.trim()) return
        setSaving(true)
        await onAdd(title.trim(), desc.trim())
        setSaving(false)
    }

    return (
        <div className="flex flex-col gap-2 p-3 rounded-lg bg-[#1b1b1b] border border-zinc-700 mt-1">
            <input
                autoFocus
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleSave() }}
                placeholder="Module title"
                className="font-serif text-sm bg-transparent text-white border-b border-zinc-700 pb-1.5 focus:outline-none placeholder:text-zinc-600 focus:border-zinc-500 transition-colors"
            />
            <textarea
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Brief description (optional)"
                rows={2}
                className="font-serif text-xs bg-transparent text-zinc-400 focus:outline-none placeholder:text-zinc-600 resize-none leading-relaxed"
            />
            <div className="flex gap-2 mt-1">
                <button
                    onClick={handleSave}
                    disabled={!title.trim() || saving}
                    className="text-xs font-serif px-3 py-1.5 bg-white text-black rounded-md disabled:opacity-40 hover:bg-zinc-200 active:scale-95 transition-all"
                >
                    {saving ? "Saving…" : "Save module"}
                </button>
                <button onClick={onCancel} className="text-xs font-serif text-zinc-500 hover:text-white px-2 transition-colors">
                    Cancel
                </button>
            </div>
        </div>
    )
}


interface ModuleEditorProps {
    module: ModuleResponse
    courseID: number
    onUpdate: (moduleId: number, title: string, description: string) => void
}

function ModuleEditor({ module, courseID, onUpdate }: ModuleEditorProps) {
    const [title, setTitle] = useState(module.title)
    const [desc, setDesc] = useState(module.description)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")

    useEffect(() => {
        setTitle(module.title)
        setDesc(module.description)
        setError("")
    }, [module.id])

    const handleSave = async () => {
        if (!title.trim()) return
        setSaving(true)
        const ok = await updateModule(courseID, module.id, { title: title.trim(), description: desc.trim() }, setError)
        if (ok) onUpdate(module.id, title.trim(), desc.trim())
        setSaving(false)
    }

    return (
        <div className="flex flex-col gap-6 max-w-2xl">
            <div>
                <p className="font-serif text-zinc-400 text-xs tracking-widest uppercase mb-1">Module</p>
                <h2 className="font-serif text-white text-2xl font-semibold">
                    {module.title || "Untitled Module"}
                </h2>
            </div>

            {error && <p className={ERROR_THEMES.text}>{error}</p>}

            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                    <label className="font-serif text-white text-sm">Title</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className={INPUT_THEMES.text}
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <label className="font-serif text-white text-sm">Description</label>
                    <textarea
                        value={desc}
                        onChange={(e) => setDesc(e.target.value)}
                        rows={4}
                        className={`${INPUT_THEMES.text} h-auto resize-none leading-relaxed`}
                    />
                </div>

                <button
                    onClick={handleSave}
                    disabled={saving || !title.trim()}
                    className="self-start flex items-center gap-2 px-4 py-2 rounded-md bg-white text-black font-serif font-semibold text-sm hover:bg-zinc-200 active:scale-95 transition-all duration-200 disabled:opacity-40"
                >
                    <Save size={14} />
                    {saving ? "Saving…" : "Save changes"}
                </button>
            </div>
        </div>
    )
}


interface VideoEditorProps {
    component: ComponentResponse
    courseID: number
    onStatusChange: (id: number, status: ComponentStatus) => void
}

function VideoEditor({ component, courseID, onStatusChange }: VideoEditorProps) {
    const [uploadPct, setUploadPct] = useState(0)
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState("")

    useEffect(() => {
        if (component.status !== "processing") return
        const interval = setInterval(async () => {
            const status = await pollVideoStatus(component.id)
            onStatusChange(component.id, status)
            if (status !== "processing") clearInterval(interval)
        }, 3000)
        return () => clearInterval(interval)
    }, [component.id, component.status, onStatusChange])

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        setUploading(true)
        setUploadPct(0)
        setError("")
        const ok = await uploadVideo(courseID, component.id, file, setUploadPct, setError)
        setUploading(false)
        if (ok) onStatusChange(component.id, "processing")
        e.target.value = ""
    }

    if (component.status === "ready") {
        return (
            <div className="flex items-start gap-3 p-5 bg-emerald-900/20 border border-emerald-800 rounded-lg">
                <CheckCircle size={18} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                    <p className="font-serif text-white text-sm font-semibold">Video ready</p>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        Low, mid, and high quality HLS streams are ready and cached in Varnish.
                    </p>
                </div>
            </div>
        )
    }

    if (component.status === "processing") {
        return (
            <div className="flex items-start gap-3 p-5 bg-amber-900/20 border border-amber-800 rounded-lg">
                <Loader size={18} className="text-amber-400 animate-spin flex-shrink-0 mt-0.5" />
                <div>
                    <p className="font-serif text-white text-sm font-semibold">Transcoding in progress</p>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        Workers are generating low, mid, and high quality HLS chunks. You can leave this page — the task runs in the background and the status is restored when you return.
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-5">
            {error && (
                <div className="flex items-start gap-2 p-3 bg-red-900/20 border border-red-800 rounded-lg">
                    <AlertCircle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-red-400 font-serif">{error}</p>
                </div>
            )}

            <label
                className={`flex flex-col items-center justify-center gap-4 border-2 border-dashed rounded-lg p-12 transition-colors ${
                    uploading
                        ? "border-zinc-700 cursor-not-allowed"
                        : "border-zinc-700 hover:border-zinc-500 cursor-pointer"
                }`}
            >
                <Video size={36} className="text-zinc-600" />
                <div className="text-center">
                    <p className="font-serif text-white text-sm font-semibold">Upload MP4</p>
                    <p className="text-xs text-zinc-500 mt-1 leading-relaxed max-w-xs">
                        The raw file is not stored — it will be transcoded into three HLS quality tiers by FFmpeg workers and stored as chunks.
                    </p>
                </div>
                <input
                    type="file"
                    accept="video/mp4"
                    className="hidden"
                    onChange={handleFileChange}
                    disabled={uploading}
                />
            </label>

            {uploading && (
                <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-xs font-serif text-zinc-400">
                        <span>Uploading…</span>
                        <span>{uploadPct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-white rounded-full transition-all duration-300"
                            style={{ width: `${uploadPct}%` }}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}


interface DocumentEditorProps {
    component: ComponentResponse
    onStatusChange: (id: number, status: ComponentStatus) => void
}

function DocumentEditor({ component, onStatusChange }: DocumentEditorProps) {
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState("")

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        setUploading(true)
        setError("")
        const ok = await uploadDocument(component.id, file, setError)
        setUploading(false)
        if (ok) onStatusChange(component.id, "ready")
        e.target.value = ""
    }

    if (component.status === "ready") {
        return (
            <div className="flex items-start gap-3 p-5 bg-emerald-900/20 border border-emerald-800 rounded-lg">
                <CheckCircle size={18} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                    <p className="font-serif text-white text-sm font-semibold">Document uploaded</p>
                    <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        Stored in SeaweedFS and queued for embedding into the RAG pipeline for AI course context.
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-5">
            {error && (
                <div className="flex items-start gap-2 p-3 bg-red-900/20 border border-red-800 rounded-lg">
                    <AlertCircle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-red-400 font-serif">{error}</p>
                </div>
            )}

            <label
                className={`flex flex-col items-center justify-center gap-4 border-2 border-dashed rounded-lg p-12 transition-colors ${
                    uploading
                        ? "border-zinc-700 cursor-not-allowed"
                        : "border-zinc-700 hover:border-zinc-500 cursor-pointer"
                }`}
            >
                <FileText size={36} className="text-zinc-600" />
                <div className="text-center">
                    <p className="font-serif text-white text-sm font-semibold">Upload Document</p>
                    <p className="text-xs text-zinc-500 mt-1">PDF, DOCX, or PPT</p>
                </div>
                <input
                    type="file"
                    accept=".pdf,.docx,.pptx,.ppt"
                    className="hidden"
                    onChange={handleFileChange}
                    disabled={uploading}
                />
            </label>

            {uploading && (
                <div className="flex items-center gap-2 text-sm text-zinc-400 font-serif">
                    <Loader size={14} className="animate-spin" />
                    Uploading…
                </div>
            )}
        </div>
    )
}


interface QuizEditorProps {
    component: ComponentResponse
}

function QuizEditor({ component }: QuizEditorProps) {
    const [questions, setQuestions] = useState<QuizQuestion[]>([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)
    const [error, setError] = useState("")

    useEffect(() => {
        setLoading(true)
        setSaved(false)
        fetchQuizQuestions(component.id).then((qs) => {
            setQuestions(qs.length > 0 ? qs : [])
            setLoading(false)
        })
    }, [component.id])

    const addQuestion = () => setQuestions((prev) => [...prev, BLANK_QUESTION()])

    const removeQuestion = (idx: number) =>
        setQuestions((prev) => prev.filter((_, i) => i !== idx))

    const updateQuestion = (idx: number, patch: Partial<QuizQuestion>) =>
        setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)))

    const updateOption = (qIdx: number, optIdx: number, value: string) => {
        setQuestions((prev) =>
            prev.map((q, i) => {
                if (i !== qIdx) return q
                const opts = [...q.options] as [string, string, string, string]
                opts[optIdx] = value
                return { ...q, options: opts }
            })
        )
    }

    const handleSave = async () => {
        setSaving(true)
        setSaved(false)
        const ok = await saveQuiz(component.id, questions, setError)
        if (ok) setSaved(true)
        setSaving(false)
    }

    if (loading) {
        return (
            <div className="flex items-center gap-2 text-zinc-500 font-serif text-sm">
                <Loader size={14} className="animate-spin" />
                Loading questions…
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-5 max-w-2xl">
            {error && <p className={ERROR_THEMES.text}>{error}</p>}

            {questions.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-3 py-10 border-2 border-dashed border-zinc-800 rounded-lg">
                    <HelpCircle size={28} className="text-zinc-600" />
                    <p className="font-serif text-zinc-500 text-sm">No questions yet.</p>
                </div>
            )}

            {questions.map((q, qIdx) => (
                <div
                    key={qIdx}
                    className="rounded-lg bg-[#1b1b1b] border border-zinc-800 p-5 flex flex-col gap-4"
                >
                    {/* question header */}
                    <div className="flex items-center justify-between">
                        <p className="font-serif text-white text-sm font-semibold">
                            Question {qIdx + 1}
                        </p>
                        <button
                            onClick={() => removeQuestion(qIdx)}
                            className={BUTTON_THEMES.icon}
                        >
                            <X size={14} />
                        </button>
                    </div>

                    {/* question text */}
                    <input
                        type="text"
                        value={q.question}
                        onChange={(e) => updateQuestion(qIdx, { question: e.target.value })}
                        placeholder="Question text"
                        className={INPUT_THEMES.text}
                    />

                    {/* options */}
                    <div className="flex flex-col gap-2">
                        <p className="text-xs text-zinc-500 font-serif">Options — select the correct answer</p>
                        {q.options.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-3">
                                <input
                                    type="radio"
                                    name={`correct-${qIdx}`}
                                    checked={q.correct_option === optIdx}
                                    onChange={() => updateQuestion(qIdx, { correct_option: optIdx })}
                                    className="accent-white flex-shrink-0 cursor-pointer"
                                />
                                <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                                    placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                                    className={`${INPUT_THEMES.text} flex-1`}
                                />
                            </div>
                        ))}
                    </div>

                    {/* reason */}
                    <div className="flex flex-col gap-1">
                        <label className="text-xs text-zinc-500 font-serif">
                            Reason for correct answer
                            <span className="ml-1 text-zinc-600">(shown to student after submission)</span>
                        </label>
                        <textarea
                            value={q.reason}
                            onChange={(e) => updateQuestion(qIdx, { reason: e.target.value })}
                            placeholder="Explain why this answer is correct"
                            rows={2}
                            className={`${INPUT_THEMES.text} h-auto resize-none leading-relaxed`}
                        />
                    </div>
                </div>
            ))}

            {/* action row */}
            <div className="flex items-center gap-3 pt-1">
                <button
                    onClick={addQuestion}
                    className="flex items-center gap-2 border border-zinc-700 rounded-md px-4 py-2 text-zinc-300 text-sm font-serif hover:border-zinc-500 hover:text-white active:scale-95 transition-all duration-200"
                >
                    <Plus size={14} />
                    Add question
                </button>

                {questions.length > 0 && (
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 px-4 py-2 rounded-md bg-white text-black font-serif font-semibold text-sm hover:bg-zinc-200 active:scale-95 transition-all duration-200 disabled:opacity-40"
                    >
                        <Save size={14} />
                        {saving ? "Saving…" : "Save quiz"}
                    </button>
                )}

                {saved && (
                    <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-serif">
                        <CheckCircle size={12} />
                        Saved
                    </span>
                )}
            </div>
        </div>
    )
}


const ContentCreationPage = () => {
    const { courseID } = useParams<{ courseID: string }>()
    const navigate = useNavigate()
    const cID = Number(courseID)

    const [courseTitle, setCourseTitle] = useState("")
    const [modules, setModules] = useState<ModuleResponse[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null)
    const [selectedComponentId, setSelectedComponentId] = useState<number | null>(null)

    const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set())
    const [showAddModule, setShowAddModule] = useState(false)
    const [addingComponentToModule, setAddingComponentToModule] = useState<number | null>(null)
    const [movingModuleId, setMovingModuleId] = useState<number | null>(null)

    useEffect(() => {
        getCourseByID(cID, setError).then((raw) => {
            if (!raw) { setLoading(false); return }
            const course = raw as any
            setCourseTitle(course.title ?? course.Title ?? "")
            const rawModules: any[] = course.modules ?? course.Modules ?? []
            setModules(
                rawModules
                    .map(normalizeModule)
                    .sort((a, b) => a.sort_order - b.sort_order)
            )
            setLoading(false)
        })
    }, [cID])

    const selectedModule = modules.find((m) => m.id === selectedModuleId) ?? null
    const selectedComponent = modules
        .flatMap((m) => m.components ?? [])
        .find((c) => c.id === selectedComponentId) ?? null

    
    const toggleExpand = (id: number) =>
        setExpandedModules((prev) => {
            const next = new Set(prev)
            next.has(id) ? next.delete(id) : next.add(id)
            return next
        })

    const handleSelectModule = (id: number) => {
        setSelectedModuleId(id)
        setSelectedComponentId(null)
    }

    const handleSelectComponent = (id: number) => {
        setSelectedComponentId(id)
        setSelectedModuleId(null)
    }

    const handleAddModule = async (title: string, description: string) => {
        const raw = await createModule(cID, { title, description }, setError) as any
        if (!raw) return
        const id: number = raw.module_id ?? raw.ModuleID ?? raw.id ?? raw.ID ?? 0
        const newMod: ModuleResponse = {
            id,
            course_id: cID,
            title,
            description,
            sort_order: modules.length,
            components: [],
            is_completed: false,
            created_at: new Date().toISOString(),
        }
        setModules((prev) => [...prev, newMod])
        setExpandedModules((prev) => new Set([...prev, id]))
        setSelectedModuleId(id)
        setSelectedComponentId(null)
        setShowAddModule(false)
    }

    const handleAddComponent = async (moduleId: number, type: ComponentType, title: string) => {
        const raw = await createComponent(cID, moduleId, { type, title }, setError) as any
        if (!raw) return
        const id: number = raw.component_id ?? raw.ComponentID ?? raw.id ?? raw.ID ?? 0
        const parentModule = modules.find((m) => m.id === moduleId)
        const newComp: ComponentResponse = {
            id,
            module_id: moduleId,
            type,
            title,
            status: "empty",
            sort_order: parentModule?.components?.length ?? 0,
            created_at: new Date().toISOString(),
        }
        setModules((prev) =>
            prev.map((m) =>
                m.id !== moduleId ? m : { ...m, components: [...(m.components ?? []), newComp] }
            )
        )
        setAddingComponentToModule(null)
        setSelectedComponentId(id)
        setSelectedModuleId(null)
    }

    const handleModuleUpdate = (id: number, title: string, description: string) =>
        setModules((prev) => prev.map((m) => (m.id !== id ? m : { ...m, title, description })))

    const handleComponentStatusChange = useCallback(
        (id: number, status: ComponentStatus) =>
            setModules((prev) =>
                prev.map((m) => ({
                    ...m,
                    components: (m.components ?? []).map((c) =>
                        c.id !== id ? c : { ...c, status }
                    ),
                }))
            ),
        []
    )

    const moveModule = async (moduleId: number, direction: "up" | "down") => {
        const idx = modules.findIndex((m) => m.id === moduleId)
        if (direction === "up" && idx === 0) return
        if (direction === "down" && idx === modules.length - 1) return
        const newIdx = direction === "up" ? idx - 1 : idx + 1
        const reordered = [...modules]
        ;[reordered[idx], reordered[newIdx]] = [reordered[newIdx], reordered[idx]]
        const withOrder = reordered.map((m, i) => ({ ...m, sort_order: i }))
        setMovingModuleId(moduleId)
        setTimeout(() => setMovingModuleId(null), 400)
        setModules(withOrder)
        await reorderModules(cID, { module_ids: withOrder.map((m) => m.id) }, setError)
    }

    
    const renderRightPanel = () => {
        if (selectedModule) {
            return (
                <ModuleEditor
                    module={selectedModule}
                    courseID={cID}
                    onUpdate={handleModuleUpdate}
                />
            )
        }

        if (selectedComponent) {
            return (
                <div className="flex flex-col gap-5 max-w-2xl">
                    <div>
                        <p className="font-serif text-zinc-400 text-xs tracking-widest uppercase mb-1 capitalize">
                            {selectedComponent.type}
                        </p>
                        <h2 className="font-serif text-white text-2xl font-semibold">
                            {selectedComponent.title}
                        </h2>
                    </div>

                    {selectedComponent.type === "video" && (
                        <VideoEditor
                            component={selectedComponent}
                            courseID={cID}
                            onStatusChange={handleComponentStatusChange}
                        />
                    )}
                    {selectedComponent.type === "document" && (
                        <DocumentEditor
                            component={selectedComponent}
                            onStatusChange={handleComponentStatusChange}
                        />
                    )}
                    {selectedComponent.type === "quiz" && (
                        <QuizEditor component={selectedComponent} />
                    )}
                </div>
            )
        }

        return (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                <BookOpen size={36} className="text-zinc-700" />
                <p className="font-serif text-zinc-500 text-lg">Nothing selected</p>
                <p className="text-xs text-zinc-600 max-w-xs leading-relaxed">
                    Click a module to edit its details, or a component to upload content.
                </p>
            </div>
        )
    }

    
    if (loading) {
        return (
            <div className="bg-[#141414] h-full w-full flex items-center justify-center">
                <Loader size={24} className="text-zinc-600 animate-spin" />
            </div>
        )
    }

    
    return (
        <div className="bg-[#141414] h-full w-full flex flex-col overflow-hidden">

            {/* top bar */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 flex-shrink-0">
                <div>
                    <p className="font-serif text-zinc-400 text-xs tracking-widest uppercase">
                        Content Creation
                    </p>
                    <p className="font-serif text-white font-semibold truncate max-w-md">
                        {courseTitle}
                    </p>
                </div>
                <button
                    onClick={() => navigate(`/lecturer/courses/${cID}/preview`)}
                    className="flex items-center gap-2 border border-zinc-700 rounded-md px-4 py-2 text-zinc-300 text-sm font-serif hover:border-zinc-500 hover:text-white active:scale-95 transition-all duration-200"
                >
                    <Eye size={14} />
                    Preview course
                </button>
            </div>

            {error && (
                <p className="font-serif text-red-500 text-sm px-6 py-2 border-b border-zinc-800 flex-shrink-0">
                    {error}
                </p>
            )}

            {/* body */}
            <div className="flex flex-1 overflow-hidden">

                {/* left panel — module + component tree */}
                <div className="w-72 flex-shrink-0 border-r border-zinc-800 flex flex-col overflow-hidden">
                    <div className="px-4 py-3 border-b border-zinc-800 flex-shrink-0">
                        <p className="font-serif text-zinc-400 text-xs tracking-widest uppercase">
                            Modules
                        </p>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1 [scrollbar-color:_#6b7280_#141414]">
                        {modules.map((mod, idx) => (
                            <ModuleItem
                                key={mod.id}
                                module={mod}
                                isFirst={idx === 0}
                                isLast={idx === modules.length - 1}
                                isMoving={movingModuleId === mod.id}
                                isSelected={selectedModuleId === mod.id}
                                isExpanded={expandedModules.has(mod.id)}
                                selectedComponentId={selectedComponentId}
                                addingComponentToModuleId={addingComponentToModule}
                                onMoveUp={() => moveModule(mod.id, "up")}
                                onMoveDown={() => moveModule(mod.id, "down")}
                                onSelect={() => handleSelectModule(mod.id)}
                                onToggleExpand={() => toggleExpand(mod.id)}
                                onSelectComponent={handleSelectComponent}
                                onSetAddingComponent={setAddingComponentToModule}
                                onAddComponent={handleAddComponent}
                            />
                        ))}

                        {modules.length === 0 && !showAddModule && (
                            <p className="text-xs text-zinc-600 font-serif italic px-2 py-3">
                                No modules yet. Add your first one below.
                            </p>
                        )}

                        {showAddModule ? (
                            <AddModuleForm
                                onAdd={handleAddModule}
                                onCancel={() => setShowAddModule(false)}
                            />
                        ) : (
                            <button
                                onClick={() => setShowAddModule(true)}
                                className="flex items-center gap-2 px-3 py-2 text-zinc-500 hover:text-white text-sm font-serif transition-colors duration-200 mt-1"
                            >
                                <Plus size={14} />
                                Add module
                            </button>
                        )}
                    </div>
                </div>

                {/* right panel — editor */}
                <div className="flex-1 overflow-y-auto p-8 [scrollbar-color:_#6b7280_#141414]">
                    {renderRightPanel()}
                </div>
            </div>
        </div>
    )
}

export default ContentCreationPage