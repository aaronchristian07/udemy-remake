import logging

import grpc

from app.domain.schemas import CourseSummary
from app.delivery.grpc.pb import course_pb2, course_pb2_grpc

logger = logging.getLogger(__name__)


class CourseGRPCClient:
    def __init__(self, channel: grpc.aio.Channel) -> None:
        self._stub = course_pb2_grpc.CourseServiceStub(channel)

    async def check_enrollment(self, user_id: int, course_id: int) -> bool:
        try:
            response = await self._stub.CheckEnrollment(
                course_pb2.CheckEnrollmentRequest(user_id=user_id, course_id=course_id)
            )
        except grpc.aio.AioRpcError as exc:
            logger.warning("CheckEnrollment rpc failed: %s", exc.code())
            return False
        return response.enrolled

    async def get_course_summary(self, course_id: int) -> CourseSummary | None:
        try:
            response = await self._stub.GetCourseSummary(
                course_pb2.GetCourseSummaryRequest(course_id=course_id)
            )
        except grpc.aio.AioRpcError as exc:
            logger.warning("GetCourseSummary rpc failed: %s", exc.code())
            return None

        return CourseSummary(
            course_id=response.course_id,
            title=response.title,
            price=response.price,
            thumbnail_url=response.thumbnail_url,
            lecturer_username=response.lecturer_username,
            short_description=response.description,
            category=response.category,
            level=response.level,
            module_titles=list(response.module_titles),
        )

    async def list_published_courses(self, limit: int = 0) -> list[CourseSummary]:
        response = await self._stub.ListPublishedCourses(
            course_pb2.ListPublishedCoursesRequest(limit=limit)
        )
        return [
            CourseSummary(
                course_id=entry.course_id,
                title=entry.title,
                short_description=entry.short_description,
                category=entry.category,
                level=entry.level,
                price=entry.price,
                thumbnail_url=entry.thumbnail_url,
                lecturer_username=entry.lecturer_username,
                rating=entry.rating,
            )
            for entry in response.courses
        ]
