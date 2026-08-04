import { MessageSquare } from "react-feather";
import { AiChatPane } from "./AiChatPane";

interface CourseContentAiTabProps {
    courseID: number;
    /** Lecturer previewing their own course — chat is read-only here. */
    previewMode?: boolean;
}

/**
 * The AI tab of CourseContentPage. RAG mode: answers are grounded in this
 * course's indexed documents and nothing else.
 *
 * Layout contract: the parent allocates the height, this fills it and keeps all
 * scrolling internal.
 */
export function CourseContentAiTab({
    courseID,
    previewMode = false,
}: CourseContentAiTabProps) {
    if (previewMode) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-center px-6">
                <MessageSquare size={32} className="text-zinc-700" />
                <p className="font-serif text-zinc-500 text-lg">
                    Ask the AI about this course
                </p>
                <p className="text-xs text-zinc-600 max-w-sm leading-relaxed">
                    AI chat is disabled in preview mode.
                </p>
            </div>
        );
    }

    return (
        <div className="h-full w-full overflow-hidden">
            <AiChatPane mode="course" courseID={courseID} />
        </div>
    );
}
