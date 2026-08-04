import asyncio
import logging
import time

from app.domain.course_client import CourseClient
from app.domain.schemas import CourseSummary

logger = logging.getLogger(__name__)


class CatalogCache:
    def __init__(self, course_client: CourseClient, ttl_seconds: int = 300) -> None:
        self._course_client = course_client
        self._ttl = ttl_seconds
        self._catalog: list[CourseSummary] = []
        self._last_refresh: float = 0.0
        self._lock = asyncio.Lock()

    def _is_fresh(self) -> bool:
        return bool(self._catalog) and (
            time.monotonic() - self._last_refresh < self._ttl
        )

    async def get_catalog(self) -> list[CourseSummary]:
        if self._is_fresh():
            return self._catalog

        async with self._lock:
            if self._is_fresh():
                return self._catalog

            try:
                self._catalog = await self._course_client.list_published_courses()
                self._last_refresh = time.monotonic()
            except Exception as exc:  # noqa: BLE001
                logger.warning("catalog refresh failed, serving stale: %s", exc)

        return self._catalog

    async def invalidate(self) -> None:
        async with self._lock:
            self._last_refresh = 0.0
