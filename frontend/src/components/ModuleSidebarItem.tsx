import { CheckCircle, ChevronDown, ChevronRight, FileText, HelpCircle, Lock, Video } from "react-feather"
import type { ComponentType, ModuleData } from "../dto/course/courseDto"

interface ModuleSidebarItemProps {
    module: ModuleData
    index: number
    locked: boolean
    isExpanded: boolean
    activeComponentId: number | null
    onToggleExpand: () => void
    onSelectComponent: (componentId: number) => void
}

const COMPONENT_ICON: Record<ComponentType, React.ReactNode> = {
    video:    <Video size={12} />,
    document: <FileText size={12} />,
    quiz:     <HelpCircle size={12} />,
}


function isModuleDone(mod: ModuleData): boolean {
    return mod.components.length > 0 && mod.components.every((c) => c.is_completed)
}

const ModuleSidebarItem = ({
    module,
    index,
    locked,
    isExpanded,
    activeComponentId,
    onToggleExpand,
    onSelectComponent,
}: ModuleSidebarItemProps) => {
    const done = isModuleDone(module)

    return (
        <div className={`flex flex-col ${locked ? "opacity-40" : ""}`}>
            <button
                onClick={() => !locked && onToggleExpand()}
                disabled={locked}
                className="flex items-center gap-2 px-3 py-2.5 rounded-md hover:bg-zinc-800 transition-colors duration-150 disabled:cursor-not-allowed disabled:hover:bg-transparent text-left"
            >
                {locked ? (
                    <Lock size={13} className="text-zinc-600 flex-shrink-0" />
                ) : isExpanded ? (
                    <ChevronDown size={13} className="text-zinc-500 flex-shrink-0" />
                ) : (
                    <ChevronRight size={13} className="text-zinc-500 flex-shrink-0" />
                )}

                <span className="flex-1 min-w-0">
                    <span className="text-xs text-zinc-500 font-serif block">Module {index + 1}</span>
                    <span className="text-sm font-serif text-white truncate block">
                        {module.title || "Untitled Module"}
                    </span>
                </span>

                {done && (
                    <CheckCircle size={14} className="text-emerald-400 flex-shrink-0" />
                )}
            </button>

            {isExpanded && !locked && (
                <div className="ml-6 flex flex-col gap-0.5 mb-1">
                    {module.components.map((comp) => (
                        <button
                            key={comp.id}
                            onClick={() => onSelectComponent(comp.id)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-left transition-colors duration-150 ${
                                activeComponentId === comp.id
                                    ? "bg-zinc-700 text-white"
                                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                            }`}
                        >
                            <span className="text-zinc-500 flex-shrink-0">{COMPONENT_ICON[comp.type]}</span>
                            <span className="flex-1 text-xs font-serif truncate">{comp.title}</span>
                            {comp.is_completed && (
                                <CheckCircle size={11} className="text-emerald-400 flex-shrink-0" />
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

export default ModuleSidebarItem