from typing import Protocol

from .schemas import AIMessage, AISession


class SessionRepository(Protocol):
    async def migrate(self) -> None: ...

    async def create(
        self, user_id: int, course_id: int | None, title: str
    ) -> AISession: ...

    async def get(self, session_id: str) -> AISession | None: ...

    async def list_by_user(
        self, user_id: int, course_id: int | None
    ) -> list[AISession]: ...

    async def update_title(self, session_id: str, title: str) -> None: ...

    async def insert_message(
        self, session_id: str, role: str, content: str
    ) -> AIMessage: ...

    async def get_messages(self, session_id: str) -> list[AIMessage]: ...

    async def get_recent_messages(
        self, session_id: str, limit: int = 10
    ) -> list[AIMessage]:
        ...
