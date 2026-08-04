import os
from dataclasses import dataclass


def _must_env(key: str) -> str:
    value = os.getenv(key)
    if not value:
        raise RuntimeError(f"required env var {key} is not set")
    return value


@dataclass(frozen=True)
class Config:
    gemini_api_key: str
    gemini_model: str
    gemini_concurrency_limit: int

    qdrant_host: str
    qdrant_port: int

    embedding_model: str

    auth_grpc_addr: str
    course_grpc_addr: str

    session_db_url: str

    http_port: int
    grpc_port: int

    cors_origin: str
    catalog_ttl_seconds: int

    @classmethod
    def load(cls) -> "Config":
        return cls(
            gemini_api_key=_must_env("GEMINI_API_KEY"),
            gemini_model=os.getenv("GEMINI_MODEL", "gemini-2.0-flash"),
            gemini_concurrency_limit=int(os.getenv("GEMINI_CONCURRENCY_LIMIT", "3")),
            qdrant_host=os.getenv("QDRANT_HOST", "qdrant"),
            qdrant_port=int(os.getenv("QDRANT_PORT", "6333")),
            embedding_model=os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2"),
            auth_grpc_addr=os.getenv("AUTH_GRPC_ADDR", "auth-service:50051"),
            course_grpc_addr=os.getenv("COURSE_GRPC_ADDR", "course-service:50052"),
            session_db_url=_must_env("SESSION_DB_URL"),
            http_port=int(os.getenv("HTTP_PORT", "8086")),
            grpc_port=int(os.getenv("GRPC_PORT", "50057")),
            cors_origin=os.getenv("FRONTEND_URL", "http://localhost:5173"),
            catalog_ttl_seconds=int(os.getenv("CATALOG_TTL_SECONDS", "300")),
        )
