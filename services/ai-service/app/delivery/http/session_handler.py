from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.domain.course_client import CourseClient
from app.domain.errors import SessionNotFoundError, UnauthorizedError
from app.domain.schemas import AIMessage, AISession, CreateSessionRequest, UserContext
from app.usecase.session_usecase import SessionUsecase

from .deps import (
    authorize_course_access,
    get_course_client,
    get_current_user,
    get_session_usecase,
)

router = APIRouter(prefix="/api/ai", tags=["ai-sessions"])


@router.post(
    "/sessions", response_model=AISession, status_code=status.HTTP_201_CREATED
)
async def create_session(
    req: CreateSessionRequest,
    user: UserContext = Depends(get_current_user),
    session_usecase: SessionUsecase = Depends(get_session_usecase),
    course_client: CourseClient = Depends(get_course_client),
) -> AISession:
    if req.course_id is not None:
        await authorize_course_access(course_client, user, req.course_id)

    return await session_usecase.create_session(user.user_id, req.course_id)


@router.get("/sessions", response_model=list[AISession])
async def list_sessions(
    course_id: int | None = Query(
        default=None,
        description="Course-scoped sessions. Omit for the general assistant.",
    ),
    user: UserContext = Depends(get_current_user),
    session_usecase: SessionUsecase = Depends(get_session_usecase),
) -> list[AISession]:
    return await session_usecase.list_sessions(user.user_id, course_id)


@router.get("/sessions/{session_id}/messages", response_model=list[AIMessage])
async def get_messages(
    session_id: str,
    user: UserContext = Depends(get_current_user),
    session_usecase: SessionUsecase = Depends(get_session_usecase),
) -> list[AIMessage]:
    try:
        return await session_usecase.get_messages(session_id, user.user_id)
    except SessionNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="session not found"
        ) from None
    except UnauthorizedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="forbidden"
        ) from None
