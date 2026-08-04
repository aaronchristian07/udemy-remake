from dataclasses import dataclass

from fastapi import Depends, Header, HTTPException, Request, status

from app.domain.auth_client import AuthClient
from app.domain.course_client import CourseClient
from app.domain.errors import SessionNotFoundError, UnauthorizedError
from app.domain.schemas import UserContext
from app.usecase.rag_usecase import RAGUsecase
from app.usecase.recommend_usecase import RecommendUsecase
from app.usecase.session_usecase import SessionUsecase


@dataclass(frozen=True)
class Container:
    auth_client: AuthClient
    course_client: CourseClient
    rag_usecase: RAGUsecase
    recommend_usecase: RecommendUsecase
    session_usecase: SessionUsecase


def get_container(request: Request) -> Container:
    container = getattr(request.app.state, "container", None)
    if container is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="service not initialised",
        )
    return container


def get_session_usecase(
    container: Container = Depends(get_container),
) -> SessionUsecase:
    return container.session_usecase


def get_rag_usecase(container: Container = Depends(get_container)) -> RAGUsecase:
    return container.rag_usecase


def get_recommend_usecase(
    container: Container = Depends(get_container),
) -> RecommendUsecase:
    return container.recommend_usecase


def get_course_client(container: Container = Depends(get_container)) -> CourseClient:
    return container.course_client


async def get_current_user(
    authorization: str = Header(..., alias="Authorization"),
    container: Container = Depends(get_container),
) -> UserContext:
    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="missing bearer token"
        )

    user = await container.auth_client.validate_token(token)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="invalid or expired token"
        )
    return user


async def authorize_session(
    session_usecase: SessionUsecase, session_id: str, user: UserContext
) -> None:
    try:
        await session_usecase.authorize_session(session_id, user.user_id)
    except SessionNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="session not found"
        ) from None
    except UnauthorizedError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="forbidden"
        ) from None


async def authorize_course_access(
    course_client: CourseClient, user: UserContext, course_id: int
) -> None:
    if user.is_lecturer:
        return
    if await course_client.check_enrollment(user.user_id, course_id):
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN, detail="not enrolled in this course"
    )
