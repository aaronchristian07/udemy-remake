from fastapi import FastAPI

from .chat_handler import router as chat_router
from .session_handler import router as session_router


def register_routes(app: FastAPI) -> None:
    @app.get("/health", tags=["ops"])
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(chat_router)
    app.include_router(session_router)
