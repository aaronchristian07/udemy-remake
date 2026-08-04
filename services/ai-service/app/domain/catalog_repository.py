from typing import Protocol

from .schemas import CourseSummary


class CatalogRepository(Protocol):
    async def get_catalog(self) -> list[CourseSummary]:
        ...

    async def invalidate(self) -> None: ...
