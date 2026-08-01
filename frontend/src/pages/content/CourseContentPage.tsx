import { useEffect, useState, useMemo } from "react"
import { useNavigate, useParams } from "react-router"
import {
    Loader, MessageSquare, BookOpen, Plus,
} from "react-feather"
import { getCourseByID } from "../../api/course/courseApi"
import RatingSelector from "../../components/RatingSelector"
import type { ComponentData, CourseData, ModuleData } from "../../dto/course/courseDto"
import ComponentViewer from "../../components/ComponentViewer"
import ModuleSidebarItem from "../../components/ModuleSidebarItem"
import { startConversation } from "../../api/chat/chatApi"

function isModuleDone(mod: ModuleData): boolean {
    return mod.components.length > 0 && mod.components.every((c) => c.is_completed)
}

function isModuleLocked(modules: ModuleData[], index: number, previewMode: boolean): boolean {
    if (previewMode) return false
    if (index === 0) return false
    return !isModuleDone(modules[index - 1])
}

function normalizeComponent(raw: any): ComponentData {
    return {
        id:           raw.id           ?? raw.ID           ?? 0,
        module_id:    raw.module_id    ?? raw.ModuleID     ?? 0,
        type:         raw.type         ?? raw.Type         ?? "video",
        title:        raw.title        ?? raw.Title        ?? "",
        sort_order:   raw.sort_order   ?? raw.SortOrder    ?? 0,
        is_completed: raw.is_completed ?? raw.IsCompleted  ?? false,
    }
}

function normalizeModule(raw: any): ModuleData {
    const comps: ComponentData[] = (raw.components ?? raw.Components ?? []).map(normalizeComponent)
    return {
        id:          raw.id          ?? raw.ID          ?? 0,
        title:       raw.title       ?? raw.Title       ?? "",
        description: raw.description ?? raw.Description ?? "",
        sort_order:  raw.sort_order  ?? raw.SortOrder    ?? 0,
        components:  comps.sort((a, b) => a.sort_order - b.sort_order),
    }
}

function normalizeCourse(raw: any): CourseData {
    const mods: ModuleData[] = (raw.modules ?? raw.Modules ?? []).map(normalizeModule)
    return {
        id:        raw.id        ?? raw.ID        ?? 0,
        lecturer_id:        raw.lecturer_id ?? 0,
        title:     raw.title     ?? raw.Title      ?? "",
        rating:    raw.rating    ?? raw.Rating      ?? 0,
        my_rating: raw.my_rating ?? raw.MyRating    ?? 0,
        modules:   mods.sort((a, b) => a.sort_order - b.sort_order),
    }
}


// function AITab({ courseID, previewMode }: { courseID: number; previewMode: boolean }) {
function AITab({ previewMode }: { courseID: number; previewMode: boolean }) {
    return (
        <div className="flex h-full">
            <div className="w-56 flex-shrink-0 border-r border-zinc-800 flex flex-col">
                <div className="p-3 border-b border-zinc-800">
                    <button
                        disabled={previewMode}
                        className="w-full flex items-center gap-2 justify-center text-xs font-serif text-zinc-300 hover:text-white border border-zinc-700 hover:border-zinc-500 rounded-md py-2 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        <Plus size={13} />
                        New session
                    </button>
                </div>
                <div className="flex-1 flex items-center justify-center px-4">
                    <p className="text-xs text-zinc-600 font-serif text-center leading-relaxed">
                        Sessions for this course will appear here.
                    </p>
                </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center px-6">
                <MessageSquare size={32} className="text-zinc-700" />
                <p className="font-serif text-zinc-500 text-lg">Ask the AI about this course</p>
                <p className="text-xs text-zinc-600 max-w-sm leading-relaxed">
                    {previewMode
                        ? "AI chat is disabled in preview mode."
                        : "The assistant has context from this course's materials and can help clarify concepts as you learn."}
                </p>
            </div>
        </div>
    )
}


interface CourseContentPageProps {
    previewMode?: boolean
}

const CourseContentPage = ({ previewMode = false }: CourseContentPageProps) => {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const courseID = Number(id)

    const [course, setCourse] = useState<CourseData | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const [activeTab, setActiveTab] = useState<"course" | "ai">("course")
    const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set())
    const [activeComponentId, setActiveComponentId] = useState<number | null>(null)
    
    const [chatLoading, setChatLoading] = useState(false)
    const [chatError, setChatError] = useState("")

    useEffect(() => {
        setLoading(true)
        getCourseByID(courseID, setError).then((raw) => {
            if (!raw) { setLoading(false); return }
            const normalized = normalizeCourse(raw)
            setCourse(normalized)
            if (normalized.modules.length > 0) {
                setExpandedModules(new Set([normalized.modules[0].id]))
                if (normalized.modules[0].components.length > 0) {
                    setActiveComponentId(normalized.modules[0].components[0].id)
                }
            }
            setLoading(false)
        })
    }, [courseID])

    const activeComponent = useMemo(() => {
        if (!course) return null
        for (const mod of course.modules) {
            const found = mod.components.find((c) => c.id === activeComponentId)
            if (found) return found
        }
        return null
    }, [course, activeComponentId])

    const toggleExpand = (moduleId: number) =>
        setExpandedModules((prev) => {
            const next = new Set(prev)
            next.has(moduleId) ? next.delete(moduleId) : next.add(moduleId)
            return next
        })

    const handleSelectComponent = (moduleId: number, componentId: number) => {
        setExpandedModules((prev) => new Set(prev).add(moduleId))
        setActiveComponentId(componentId)
    }

    const handleComponentCompleted = (componentId: number) => {
        if (!course) return
        setCourse({
            ...course,
            modules: course.modules.map((m) => ({
                ...m,
                components: m.components.map((c) =>
                    c.id === componentId ? { ...c, is_completed: true } : c
                ),
            })),
        })
    }
    
    const handleChatWithLecturer = async () => {
        if (!course) return
        setChatLoading(true)
        setChatError("")
        const res = await startConversation({
            req: { lecturer_id: course.lecturer_id, course_id: course.id },
            setError: setChatError,
        })
        setChatLoading(false)
        if (res) {
            navigate(`/chat?conversation_id=${res.conversation.id}`)
        }
    }

    
    if (loading) {
        return (
            <div className="bg-[#141414] h-full w-full flex items-center justify-center">
                <Loader size={24} className="text-zinc-600 animate-spin" />
            </div>
        )
    }

    if (error || !course) {
        return (
            <div className="bg-[#141414] h-full w-full flex flex-col items-center justify-center gap-3">
                <p className="font-serif text-zinc-400 text-lg">
                    {error || "Course not found."}
                </p>
                <button
                    onClick={() => navigate(-1)}
                    className="text-sm font-serif text-zinc-500 hover:text-white transition-colors"
                >
                    Go back
                </button>
            </div>
        )
    }

    return (
        <div className="bg-[#141414] h-full w-full flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 flex-shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    {previewMode && (
                        <span className="text-xs font-serif px-2 py-0.5 rounded-full border border-amber-700 text-amber-400 flex-shrink-0">
                            Preview
                        </span>
                    )}
                    <h1 className="font-serif text-white font-semibold text-lg truncate">
                        {course.title}
                    </h1>
                </div>

                <div className="flex items-center gap-6 flex-shrink-0">
                    <div className="flex items-center gap-1 bg-zinc-800 rounded-md p-1">
                        <button
                            onClick={() => setActiveTab("course")}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-serif transition-colors duration-150 ${
                                activeTab === "course" ? "bg-zinc-700 text-white" : "text-zinc-400 hover:text-white"
                            }`}
                        >
                            <BookOpen size={12} />
                            Course
                        </button>
                        <button
                            onClick={() => setActiveTab("ai")}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-serif transition-colors duration-150 ${
                                activeTab === "ai" ? "bg-zinc-700 text-white" : "text-zinc-400 hover:text-white"
                            }`}
                        >
                            <MessageSquare size={12} />
                            AI
                        </button>
                    </div>
                    
                    {!previewMode && (
                        <button
                            onClick={handleChatWithLecturer}
                            disabled={chatLoading}
                            title={chatError || "Chat with lecturer"}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-serif border border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            {chatLoading
                                ? <Loader size={12} className="animate-spin" />
                                : <MessageSquare size={12} />
                            }
                            Chat with Lecturer
                        </button>
                    )}

                    {chatError && (
                        <p className="text-red-400 text-xs font-serif">{chatError}</p>
                    )}

                    {!previewMode && (
                        <RatingSelector courseID={course.id} initialRating={course.my_rating} />
                    )}
                </div>
            </div>

            {activeTab === "course" ? (
                <div className="flex flex-1 overflow-hidden">
                    <div className="w-72 flex-shrink-0 border-r border-zinc-800 overflow-y-auto p-3 flex flex-col gap-1 [scrollbar-color:_#6b7280_#141414]">
                        {course.modules.length === 0 ? (
                            <p className="text-xs text-zinc-600 font-serif italic px-3 py-4">
                                No modules yet.
                            </p>
                        ) : (
                            course.modules.map((mod, idx) => (
                                <ModuleSidebarItem
                                    key={mod.id}
                                    module={mod}
                                    index={idx}
                                    locked={isModuleLocked(course.modules, idx, previewMode)}
                                    isExpanded={expandedModules.has(mod.id)}
                                    activeComponentId={activeComponentId}
                                    onToggleExpand={() => toggleExpand(mod.id)}
                                    onSelectComponent={(compId) => handleSelectComponent(mod.id, compId)}
                                />
                            ))
                        )}
                    </div>

                    <div className="flex-1 overflow-y-auto p-8 flex justify-center [scrollbar-color:_#6b7280_#141414]">
                        {activeComponent ? (
                            <ComponentViewer
                                key={activeComponent.id}
                                component={activeComponent}
                                courseID={courseID}
                                previewMode={previewMode}
                                onCompleted={handleComponentCompleted}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center gap-3 text-center self-center">
                                <BookOpen size={36} className="text-zinc-700" />
                                <p className="font-serif text-zinc-500 text-lg">Select a component to begin</p>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="flex-1 overflow-hidden">
                    <AITab courseID={course.id} previewMode={previewMode} />
                </div>
            )}
        </div>
    )
}

export default CourseContentPage
