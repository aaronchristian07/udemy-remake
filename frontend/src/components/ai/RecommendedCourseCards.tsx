import { useEffect, useState } from "react";
import { BookOpen, Star } from "react-feather";
import { getCourseByID } from "../../api/course/courseApi";
import type { CourseResponse } from "../../dto/course/courseDto";
import { LEVEL_BADGE } from "../../util/styles";
import { formatPrice } from "../../util/fmt";

interface RecommendedCourseCardsProps {
    /**
     * Validated server-side against the published catalog, so every ID here
     * resolves to a real course — a 404 means the course was unpublished
     * between the recommendation and this fetch, not a hallucination.
     */
    courseIDs: number[];
    onCourseClick?: (course: CourseResponse) => void;
}

export function RecommendedCourseCards({
    courseIDs,
    onCourseClick,
}: RecommendedCourseCardsProps) {
    const [courses, setCourses] = useState<CourseResponse[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (courseIDs.length === 0) {
            setCourses([]);
            setLoading(false);
            return;
        }

        let cancelled = false;
        setLoading(true);

        void Promise.all(
            courseIDs.map((id) => getCourseByID(id, () => {}))
        ).then((results) => {
            if (cancelled) return;
            setCourses(results.filter((c): c is CourseResponse => c !== null));
            setLoading(false);
        });

        return () => {
            cancelled = true;
        };
    }, [courseIDs]);

    if (loading) {
        return (
            <div className="flex gap-2 mt-2 flex-wrap">
                {courseIDs.map((id) => (
                    <div
                        key={id}
                        className="w-48 h-32 rounded-lg bg-zinc-800 animate-pulse"
                    />
                ))}
            </div>
        );
    }

    if (courses.length === 0) return null;

    return (
        <div className="mt-2 flex flex-col gap-2">
            <p className="text-zinc-500 text-xs uppercase tracking-wider">
                Recommended
            </p>
            <div className="flex flex-wrap gap-2">
                {courses.map((course) => (
                    <button
                        key={course.id}
                        onClick={() => onCourseClick?.(course)}
                        className="flex flex-col gap-1.5 w-48 bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-left cursor-pointer hover:border-zinc-500 transition-colors duration-200 active:scale-95"
                    >
                        {course.thumbnail_url ? (
                            <img
                                src={course.thumbnail_url}
                                alt={course.title}
                                className="w-full h-16 object-cover rounded-md"
                            />
                        ) : (
                            <div className="w-full h-16 rounded-md bg-zinc-800 flex items-center justify-center">
                                <BookOpen size={20} className="text-zinc-600" />
                            </div>
                        )}

                        <p className="text-white text-xs font-serif leading-snug line-clamp-2">
                            {course.title}
                        </p>

                        <div className="flex items-center justify-between mt-auto">
                            <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                    LEVEL_BADGE[course.level] ??
                                    "bg-zinc-800 text-zinc-400"
                                }`}
                            >
                                {course.level}
                            </span>
                            <div className="flex items-center gap-1 text-zinc-400">
                                <Star
                                    size={10}
                                    className="fill-amber-400 text-amber-400"
                                />
                                <span className="text-[10px]">
                                    {course.rating.toFixed(1)}
                                </span>
                            </div>
                        </div>

                        <span className="text-[10px] text-zinc-400">
                            {course.price === 0 ? "Free" : formatPrice(course.price)}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
}
