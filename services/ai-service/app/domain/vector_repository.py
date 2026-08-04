from typing import Protocol

from .schemas import DocumentChunk


class VectorRepository(Protocol):
    async def ensure_collection(self) -> None:
        ...

    async def upsert_chunks(
        self,
        course_id: int,
        document_id: int,
        chunks: list[str],
        vectors: list[list[float]],
    ) -> None:
        ...

    async def search(
        self, course_id: int, query_vector: list[float], limit: int = 5
    ) -> list[DocumentChunk]:
        ...

    async def delete_by_document(self, document_id: int) -> None:
        ...
