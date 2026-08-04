import uuid

from qdrant_client import AsyncQdrantClient
from qdrant_client.models import (
    Distance,
    FieldCondition,
    Filter,
    FilterSelector,
    MatchValue,
    PointStruct,
    VectorParams,
)

from app.domain.schemas import DocumentChunk

COLLECTION_NAME = "course_docs"

_POINT_NAMESPACE = uuid.UUID("6f4d2a1e-8c3b-4f7a-9d5e-1b2c3d4e5f60")


def _point_id(document_id: int, chunk_index: int) -> str:
    return str(uuid.uuid5(_POINT_NAMESPACE, f"{document_id}:{chunk_index}"))


class QdrantVectorRepository:
    def __init__(self, client: AsyncQdrantClient, vector_size: int) -> None:
        self._client = client
        self._vector_size = vector_size

    async def ensure_collection(self) -> None:
        existing = await self._client.get_collections()
        if COLLECTION_NAME in {c.name for c in existing.collections}:
            return

        await self._client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=VectorParams(
                size=self._vector_size, distance=Distance.COSINE
            ),
        )
        await self._client.create_payload_index(
            collection_name=COLLECTION_NAME,
            field_name="course_id",
            field_schema="integer",
        )
        await self._client.create_payload_index(
            collection_name=COLLECTION_NAME,
            field_name="document_id",
            field_schema="integer",
        )

    async def upsert_chunks(
        self,
        course_id: int,
        document_id: int,
        chunks: list[str],
        vectors: list[list[float]],
    ) -> None:
        points = [
            PointStruct(
                id=_point_id(document_id, i),
                vector=vector,
                payload={
                    "course_id": course_id,
                    "document_id": document_id,
                    "chunk_index": i,
                    "chunk": chunk,
                },
            )
            for i, (chunk, vector) in enumerate(zip(chunks, vectors))
        ]
        await self._client.upsert(collection_name=COLLECTION_NAME, points=points)

    async def search(
        self, course_id: int, query_vector: list[float], limit: int = 5
    ) -> list[DocumentChunk]:
        results = await self._client.search(
            collection_name=COLLECTION_NAME,
            query_vector=query_vector,
            query_filter=Filter(
                must=[
                    FieldCondition(key="course_id", match=MatchValue(value=course_id))
                ]
            ),
            limit=limit,
        )
        return [
            DocumentChunk(
                course_id=r.payload["course_id"],
                document_id=r.payload["document_id"],
                chunk_index=r.payload["chunk_index"],
                chunk=r.payload["chunk"],
            )
            for r in results
            if r.payload
        ]

    async def delete_by_document(self, document_id: int) -> None:
        await self._client.delete(
            collection_name=COLLECTION_NAME,
            points_selector=FilterSelector(
                filter=Filter(
                    must=[
                        FieldCondition(
                            key="document_id", match=MatchValue(value=document_id)
                        )
                    ]
                )
            ),
        )
