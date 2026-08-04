from typing import Protocol

from .schemas import CourseSummary


class CourseClient(Protocol):
    async def check_enrollment(self, user_id: int, course_id: int) -> bool:
        ...

    async def get_course_summary(self, course_id: int) -> CourseSummary | None:
        ...

    async def list_published_courses(self, limit: int = 0) -> list[CourseSummary]:
        ...
