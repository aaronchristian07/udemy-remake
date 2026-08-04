import logging

import grpc

from app.domain.errors import DocumentExtractionError
from app.usecase.embed_usecase import EmbedUsecase
from app.delivery.grpc.pb import ai_pb2, ai_pb2_grpc

logger = logging.getLogger(__name__)


class AIServiceServicer(ai_pb2_grpc.AIServiceServicer):
    def __init__(self, embed_usecase: EmbedUsecase) -> None:
        self._embed_usecase = embed_usecase

    async def EmbedDocument(self, request, context):  # noqa: N802 generated name
        if request.course_id <= 0 or request.document_id <= 0:
            await context.abort(
                grpc.StatusCode.INVALID_ARGUMENT,
                "course_id and document_id are required",
            )
        if not request.document_url:
            await context.abort(
                grpc.StatusCode.INVALID_ARGUMENT, "document_url is required"
            )

        try:
            await self._embed_usecase.embed_document(
                course_id=request.course_id,
                document_id=request.document_id,
                document_url=request.document_url,
            )
        except DocumentExtractionError as exc:
            logger.warning("embed document %d failed: %s", request.document_id, exc)
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, str(exc))
        except Exception as exc:  # noqa: BLE001
            logger.exception("embed document %d failed", request.document_id)
            await context.abort(grpc.StatusCode.INTERNAL, str(exc))

        return ai_pb2.EmbedDocumentResponse(success=True)
