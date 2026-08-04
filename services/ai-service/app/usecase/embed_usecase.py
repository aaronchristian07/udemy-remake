import logging
import os
import tempfile

import httpx

from app.domain.encoder import Encoder
from app.domain.errors import DocumentExtractionError
from app.domain.vector_repository import VectorRepository

from .chunk import chunk_text
from .extract import extract_text, normalize_extension

logger = logging.getLogger(__name__)

DOWNLOAD_TIMEOUT_SECONDS = 60.0
MAX_DOCUMENT_BYTES = 50 * 1024 * 1024  # 50 MB


class EmbedUsecase:
    def __init__(self, encoder: Encoder, vector_repo: VectorRepository) -> None:
        self._encoder = encoder
        self._vector_repo = vector_repo

    async def embed_document(
        self, course_id: int, document_id: int, document_url: str
    ) -> None:
        ext = normalize_extension(document_url)
        text = await self._download_and_extract(document_url, ext)

        chunks = chunk_text(text)
        if not chunks:
            logger.info(
                "document %d for course %d produced no text — nothing to embed",
                document_id,
                course_id,
            )
            return

        vectors = await self._encoder.encode(chunks)

        await self._vector_repo.delete_by_document(document_id)
        await self._vector_repo.upsert_chunks(course_id, document_id, chunks, vectors)

        logger.info(
            "embedded %d chunks for document %d (course %d)",
            len(chunks),
            document_id,
            course_id,
        )

    async def _download_and_extract(self, document_url: str, ext: str) -> str:
        with tempfile.NamedTemporaryFile(suffix=f".{ext}", delete=False) as tmp:
            tmp_path = tmp.name

        try:
            async with httpx.AsyncClient(
                timeout=DOWNLOAD_TIMEOUT_SECONDS, follow_redirects=True
            ) as client:
                async with client.stream("GET", document_url) as response:
                    response.raise_for_status()

                    written = 0
                    with open(tmp_path, "wb") as f:
                        async for block in response.aiter_bytes():
                            written += len(block)
                            if written > MAX_DOCUMENT_BYTES:
                                raise DocumentExtractionError(
                                    f"document exceeds {MAX_DOCUMENT_BYTES} bytes"
                                )
                            f.write(block)

            return extract_text(tmp_path, ext)
        except httpx.HTTPError as exc:
            raise DocumentExtractionError(f"download failed: {exc}") from exc
        finally:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass
