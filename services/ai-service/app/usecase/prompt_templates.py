from app.domain.schemas import AIMessage, CourseSummary

RAG_SYSTEM_INSTRUCTION = (
    "You are a course assistant embedded in ESdemy. Answer the student's question "
    "using ONLY the course details and material excerpts provided below. If neither "
    "contains enough information to answer, say so explicitly instead of guessing. "
    "Do not use outside knowledge, even if you are confident about the topic. "
    "Keep answers focused and reference which excerpt you are drawing from when relevant."
)

RECOMMEND_SYSTEM_INSTRUCTION = (
    "You are ESdemy's course recommendation assistant. "
    "Recommend courses ONLY from the catalog list below — never mention or imply a course "
    "that is not in this list. If nothing in the catalog fits the student's request, "
    "say so and return an empty recommendation list rather than inventing one. "
    "Write the reply in a warm, conversational tone, and refer to courses by title. "
    "Recommend at most 3 courses."
)

_NO_CONTEXT_NOTICE = (
    "(No course material has been indexed for this course yet. Tell the student "
    "that the materials are not available to you, and do not answer from general "
    "knowledge.)"
)


def _build_course_details_block(course: CourseSummary | None) -> str:
    if course is None:
        return "(Course details are not available.)"

    lines = [
        f"- Title: {course.title}",
        f"- Price: {course.price}",
    ]
    if course.category:
        lines.append(f"- Category: {course.category}")
    if course.level:
        lines.append(f"- Level: {course.level}")
    if course.lecturer_username:
        lines.append(f"- Lecturer: {course.lecturer_username}")
    if course.short_description:
        lines.append(f"- Description: {course.short_description}")
    if course.module_titles:
        modules = "\n".join(f"  {i + 1}. {t}" for i, t in enumerate(course.module_titles))
        lines.append(f"- Modules:\n{modules}")

    return "\n".join(lines)


def build_rag_prompt(
    course: CourseSummary | None,
    context_chunks: list[str],
    history: list[AIMessage],
    question: str,
) -> str:
    course_block = _build_course_details_block(course)
    context_block = (
        "\n\n".join(f"[Excerpt {i + 1}]\n{c}" for i, c in enumerate(context_chunks))
        if context_chunks
        else _NO_CONTEXT_NOTICE
    )
    history_block = (
        "\n".join(f"{m.role}: {m.content}" for m in history) or "(no prior messages)"
    )

    return (
        f"{RAG_SYSTEM_INSTRUCTION}\n\n"
        f"# Course details\n{course_block}\n\n"
        f"# Course material excerpts\n{context_block}\n\n"
        f"# Conversation so far\n{history_block}\n\n"
        f"# Student's question\n{question}"
    )


def build_recommend_prompt(
    catalog: list[CourseSummary],
    history: list[AIMessage],
    message: str,
) -> str:
    catalog_block = (
        "\n".join(
            f"- id={c.course_id} | {c.title} | category={c.category} "
            f"| level={c.level} | price={c.price} | rating={c.rating:.1f} "
            f"| {c.short_description}"
            for c in catalog
        )
        or "(the catalog is currently empty)"
    )
    history_block = (
        "\n".join(f"{m.role}: {m.content}" for m in history) or "(no prior messages)"
    )

    return (
        f"{RECOMMEND_SYSTEM_INSTRUCTION}\n\n"
        f"# Catalog\n{catalog_block}\n\n"
        f"# Conversation so far\n{history_block}\n\n"
        f"# Student message\n{message}"
    )
