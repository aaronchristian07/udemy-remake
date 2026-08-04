import { useCallback } from "react";
import { useNavigate } from "react-router";
import type { CourseResponse } from "../../dto/course/courseDto";
import { AiChatPane } from "./AiChatPane";

interface ChatUserAiPaneProps {
    /**
     * Called when a recommended course card is tapped. Defaults to navigating to
     * the course preview; pass a handler to open a modal in place instead.
     */
    onCourseClick?: (course: CourseResponse) => void;
}

/**
 * The AI Assistant conversation shown in ChatUserPage when the user picks the
 * AI entry in ChatSidebar. Recommendation mode — the catalog assistant.
 */
export function ChatUserAiPane({ onCourseClick }: ChatUserAiPaneProps) {
    const navigate = useNavigate();

    const handleCourseClick = useCallback(
        (course: CourseResponse) => {
            if (onCourseClick) {
                onCourseClick(course);
                return;
            }
            navigate(`/courses/${course.id}`);
        },
        [onCourseClick, navigate]
    );

    return (
        <div className="h-full w-full overflow-hidden">
            <AiChatPane mode="recommend" onCourseClick={handleCourseClick} />
        </div>
    );
}
