import json
import logging
from typing import AsyncIterator

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.domain.course_client import CourseClient
from app.domain.schemas import (
    ChatCourseRequest,
    ChatRecommendRequest,
    RecommendResult,
    UserContext,
)
from app.usecase.rag_usecase import RAGUsecase
from app.usecase.recommend_usecase import RecommendUsecase
from app.usecase.session_usecase import SessionUsecase

from .deps import (
    authorize_course_access,
    authorize_session,
    get_course_client,
    get_current_user,
    get_rag_usecase,
    get_recommend_usecase,
    get_session_usecase,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/ai", tags=["ai-chat"])

SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
}


def _frame(payload: dict) -> str:
    return f"data: {json.dumps(payload)}\n\n"


DONE_FRAME = "data: [DONE]\n\n"


@router.post("/chat/course")
async def chat_course(
    req: ChatCourseRequest,
    user: UserContext = Depends(get_current_user),
    session_usecase: SessionUsecase = Depends(get_session_usecase),
    rag_usecase: RAGUsecase = Depends(get_rag_usecase),
    course_client: CourseClient = Depends(get_course_client),
) -> StreamingResponse:
    await authorize_course_access(course_client, user, req.course_id)
    await authorize_session(session_usecase, req.session_id, user)

    await session_usecase.append_message(req.session_id, "user", req.message)

    async def token_stream() -> AsyncIterator[str]:
        assembled = ""
        try:
            async for chunk in rag_usecase.answer_question_stream(
                req.course_id, req.message, req.session_id
            ):
                assembled += chunk
                yield _frame({"token": chunk})
        finally:
            if assembled:
                await session_usecase.append_message(
                    req.session_id, "assistant", assembled
                )
        yield DONE_FRAME

    return StreamingResponse(
        token_stream(), media_type="text/event-stream", headers=SSE_HEADERS
    )


@router.post("/chat/recommend")
async def chat_recommend(
    req: ChatRecommendRequest,
    user: UserContext = Depends(get_current_user),
    session_usecase: SessionUsecase = Depends(get_session_usecase),
    recommend_usecase: RecommendUsecase = Depends(get_recommend_usecase),
) -> StreamingResponse:
    await authorize_session(session_usecase, req.session_id, user)
    await session_usecase.append_message(req.session_id, "user", req.message)

    async def token_stream() -> AsyncIterator[str]:
        assembled = ""
        result: RecommendResult | None = None

        try:
            async for item in recommend_usecase.recommend_stream(
                user.user_id, req.message, req.session_id
            ):
                if isinstance(item, RecommendResult):
                    result = item
                else:
                    assembled += item
                    yield _frame({"token": item})
        finally:
            if assembled:
                await session_usecase.append_message(
                    req.session_id, "assistant", assembled
                )

        if result and result.course_ids:
            yield _frame({"recommended_course_ids": result.course_ids})

        yield DONE_FRAME

    return StreamingResponse(
        token_stream(), media_type="text/event-stream", headers=SSE_HEADERS
    )
