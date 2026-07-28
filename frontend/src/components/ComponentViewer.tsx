import type { ComponentData } from "../dto/course/courseDto"
import HLSPlayer from "./HLSPlayer"
import DocumentViewer from "./DocumentViewer"
import QuizViewer from "./QuizViewer"

interface ComponentViewerProps {
    component: ComponentData
    courseID: number
    previewMode: boolean
    onCompleted: (componentId: number) => void
}

function ComponentViewer({ component, courseID, previewMode, onCompleted }: ComponentViewerProps) {
    return (
        <div className="flex flex-col gap-5 max-w-3xl w-full">
            <div>
                <p className="font-serif text-zinc-400 text-xs tracking-widest uppercase mb-1 capitalize">
                    {component.type}
                </p>
                <h2 className="font-serif text-white text-2xl font-semibold">
                    {component.title}
                </h2>
            </div>

            {component.type === "video" && (
                <HLSPlayer
                    componentID={component.id}
                    isCompleted={component.is_completed}
                    previewMode={previewMode}
                    onCompleted={onCompleted}
                />
            )}
            {component.type === "document" && (
                <DocumentViewer
                    componentID={component.id}
                    courseID={courseID}
                    moduleID={component.module_id}
                    isCompleted={component.is_completed}
                    previewMode={previewMode}
                    onCompleted={onCompleted}
                />
            )}
            {component.type === "quiz" && (
                <QuizViewer
                    componentID={component.id}
                    isCompleted={component.is_completed}
                    previewMode={previewMode}
                    onCompleted={onCompleted}
                />
            )}
        </div>
    )
}

export default ComponentViewer