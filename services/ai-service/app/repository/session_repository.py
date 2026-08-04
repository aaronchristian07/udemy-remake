import asyncpg

from app.domain.schemas import AIMessage, AISession

_MIGRATION = """
CREATE TABLE IF NOT EXISTS ai_sessions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     BIGINT      NOT NULL,
    course_id   BIGINT,
    title       TEXT        NOT NULL DEFAULT 'New chat',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_sessions_user_course
    ON ai_sessions (user_id, course_id, created_at DESC);

CREATE TABLE IF NOT EXISTS ai_messages (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id  UUID        NOT NULL REFERENCES ai_sessions(id) ON DELETE CASCADE,
    role        TEXT        NOT NULL CHECK (role IN ('user', 'assistant')),
    content     TEXT        NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_messages_session
    ON ai_messages (session_id, created_at);
"""

_SESSION_COLUMNS = "id, user_id, course_id, title, created_at"
_MESSAGE_COLUMNS = "id, session_id, role, content, created_at"


class PostgresSessionRepository:
    def __init__(self, pool: asyncpg.Pool) -> None:
        self._pool = pool

    async def migrate(self) -> None:
        async with self._pool.acquire() as conn:
            await conn.execute("CREATE EXTENSION IF NOT EXISTS pgcrypto")
            await conn.execute(_MIGRATION)

    
    async def create(
        self, user_id: int, course_id: int | None, title: str
    ) -> AISession:
        async with self._pool.acquire() as conn:
            row = await conn.fetchrow(
                f"""
                INSERT INTO ai_sessions (user_id, course_id, title)
                VALUES ($1, $2, $3)
                RETURNING {_SESSION_COLUMNS}
                """,
                user_id,
                course_id,
                title,
            )
        return _to_session(row)

    async def get(self, session_id: str) -> AISession | None:
        async with self._pool.acquire() as conn:
            try:
                row = await conn.fetchrow(
                    f"SELECT {_SESSION_COLUMNS} FROM ai_sessions WHERE id = $1",
                    session_id,
                )
            except (asyncpg.DataError, ValueError):
                return None
        return _to_session(row) if row else None

    async def list_by_user(
        self, user_id: int, course_id: int | None
    ) -> list[AISession]:
        async with self._pool.acquire() as conn:
            if course_id is None:
                rows = await conn.fetch(
                    f"""
                    SELECT {_SESSION_COLUMNS} FROM ai_sessions
                    WHERE user_id = $1 AND course_id IS NULL
                    ORDER BY created_at DESC
                    """,
                    user_id,
                )
            else:
                rows = await conn.fetch(
                    f"""
                    SELECT {_SESSION_COLUMNS} FROM ai_sessions
                    WHERE user_id = $1 AND course_id = $2
                    ORDER BY created_at DESC
                    """,
                    user_id,
                    course_id,
                )
        return [_to_session(r) for r in rows]

    async def update_title(self, session_id: str, title: str) -> None:
        async with self._pool.acquire() as conn:
            await conn.execute(
                "UPDATE ai_sessions SET title = $1 WHERE id = $2", title, session_id
            )

    
    async def insert_message(
        self, session_id: str, role: str, content: str
    ) -> AIMessage:
        async with self._pool.acquire() as conn:
            row = await conn.fetchrow(
                f"""
                INSERT INTO ai_messages (session_id, role, content)
                VALUES ($1, $2, $3)
                RETURNING {_MESSAGE_COLUMNS}
                """,
                session_id,
                role,
                content,
            )
        return _to_message(row)

    async def get_messages(self, session_id: str) -> list[AIMessage]:
        async with self._pool.acquire() as conn:
            rows = await conn.fetch(
                f"""
                SELECT {_MESSAGE_COLUMNS} FROM ai_messages
                WHERE session_id = $1 ORDER BY created_at ASC
                """,
                session_id,
            )
        return [_to_message(r) for r in rows]

    async def get_recent_messages(
        self, session_id: str, limit: int = 10
    ) -> list[AIMessage]:
        async with self._pool.acquire() as conn:
            rows = await conn.fetch(
                f"""
                SELECT {_MESSAGE_COLUMNS} FROM ai_messages
                WHERE session_id = $1 ORDER BY created_at DESC LIMIT $2
                """,
                session_id,
                limit,
            )
        return [_to_message(r) for r in reversed(rows)]


def _to_session(row: asyncpg.Record) -> AISession:
    return AISession(
        id=str(row["id"]),
        user_id=row["user_id"],
        course_id=row["course_id"],
        title=row["title"],
        created_at=row["created_at"],
    )


def _to_message(row: asyncpg.Record) -> AIMessage:
    return AIMessage(
        id=str(row["id"]),
        session_id=str(row["session_id"]),
        role=row["role"],
        content=row["content"],
        created_at=row["created_at"],
    )
