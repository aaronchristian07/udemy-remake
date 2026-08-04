from app.domain.errors import SessionNotFoundError, UnauthorizedError
from app.domain.schemas import AIMessage, AISession
from app.domain.session_repository import SessionRepository

DEFAULT_TITLE = "New chat"
TITLE_MAX_LENGTH = 60


class SessionUsecase:
    def __init__(self, session_repo: SessionRepository) -> None:
        self._repo = session_repo

    async def create_session(self, user_id: int, course_id: int | None) -> AISession:
        return await self._repo.create(
            user_id=user_id, course_id=course_id, title=DEFAULT_TITLE
        )

    async def list_sessions(
        self, user_id: int, course_id: int | None
    ) -> list[AISession]:
        return await self._repo.list_by_user(user_id=user_id, course_id=course_id)

    async def authorize_session(self, session_id: str, requester_id: int) -> AISession:
        session = await self._repo.get(session_id)
        if session is None:
            raise SessionNotFoundError(session_id)
        if session.user_id != requester_id:
            raise UnauthorizedError("session belongs to another user")
        return session

    async def get_messages(
        self, session_id: str, requester_id: int
    ) -> list[AIMessage]:
        await self.authorize_session(session_id, requester_id)
        return await self._repo.get_messages(session_id)

    async def append_message(
        self, session_id: str, role: str, content: str
    ) -> AIMessage:
        message = await self._repo.insert_message(
            session_id=session_id, role=role, content=content
        )

        if role == "user":
            session = await self._repo.get(session_id)
            if session is not None and session.title == DEFAULT_TITLE:
                await self._repo.update_title(
                    session_id, _derive_title(content)
                )

        return message


def _derive_title(content: str) -> str:
    title = " ".join(content.split())
    if len(title) <= TITLE_MAX_LENGTH:
        return title or DEFAULT_TITLE
    return title[: TITLE_MAX_LENGTH - 1].rstrip() + "…"
