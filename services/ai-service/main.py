import asyncio
import logging
import signal

import asyncpg
import google.generativeai as genai
import grpc
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from qdrant_client import AsyncQdrantClient
from sentence_transformers import SentenceTransformer

from app.config import Config
from app.delivery.grpc.auth_client import AuthGRPCClient
from app.delivery.grpc.course_client import CourseGRPCClient
from app.delivery.grpc.embed_server import AIServiceServicer
from app.delivery.grpc.pb import ai_pb2_grpc
from app.delivery.http.deps import Container
from app.delivery.http.router import register_routes
from app.repository.catalog_cache import CatalogCache
from app.repository.encoder import SentenceTransformerEncoder
from app.repository.gemini_client import GeminiClient
from app.repository.session_repository import PostgresSessionRepository
from app.repository.vector_repository import QdrantVectorRepository
from app.usecase.embed_usecase import EmbedUsecase
from app.usecase.rag_usecase import RAGUsecase
from app.usecase.recommend_usecase import RecommendUsecase
from app.usecase.session_usecase import SessionUsecase

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s %(name)s: %(message)s",
)
logger = logging.getLogger("ai-service")


def build_app(container: Container, cors_origin: str) -> FastAPI:
    app = FastAPI(title="ESdemy AI Service", version="1.0.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[cors_origin],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.state.container = container
    register_routes(app)
    return app


async def main() -> None:
    cfg = Config.load()

    genai.configure(api_key=cfg.gemini_api_key)

    logger.info("loading sentence-transformer encoder %s", cfg.embedding_model)
    encoder = SentenceTransformerEncoder(SentenceTransformer(cfg.embedding_model))

    qdrant_client = AsyncQdrantClient(host=cfg.qdrant_host, port=cfg.qdrant_port)
    db_pool = await asyncpg.create_pool(cfg.session_db_url, min_size=2, max_size=10)

    auth_channel = grpc.aio.insecure_channel(cfg.auth_grpc_addr)
    course_channel = grpc.aio.insecure_channel(cfg.course_grpc_addr)

    vector_repo = QdrantVectorRepository(qdrant_client, encoder.vector_size)
    await vector_repo.ensure_collection()

    session_repo = PostgresSessionRepository(db_pool)
    await session_repo.migrate()

    auth_client = AuthGRPCClient(auth_channel)
    course_client = CourseGRPCClient(course_channel)
    catalog_repo = CatalogCache(course_client, ttl_seconds=cfg.catalog_ttl_seconds)
    llm = GeminiClient(cfg.gemini_model, cfg.gemini_concurrency_limit)

    embed_uc = EmbedUsecase(encoder, vector_repo)
    rag_uc = RAGUsecase(encoder, vector_repo, session_repo, llm, course_client)
    recommend_uc = RecommendUsecase(catalog_repo, session_repo, llm)
    session_uc = SessionUsecase(session_repo)

    app = build_app(
        Container(
            auth_client=auth_client,
            course_client=course_client,
            rag_usecase=rag_uc,
            recommend_usecase=recommend_uc,
            session_usecase=session_uc,
        ),
        cors_origin=cfg.cors_origin,
    )

    grpc_server = grpc.aio.server()
    ai_pb2_grpc.add_AIServiceServicer_to_server(
        AIServiceServicer(embed_uc), grpc_server
    )
    grpc_server.add_insecure_port(f"[::]:{cfg.grpc_port}")
    await grpc_server.start()
    logger.info("gRPC server listening on :%d", cfg.grpc_port)

    uvicorn_server = uvicorn.Server(
        uvicorn.Config(app, host="0.0.0.0", port=cfg.http_port, log_level="info")
    )

    stop = asyncio.Event()
    _install_signal_handlers(stop)

    async def shutdown_watcher() -> None:
        await stop.wait()
        logger.info("shutting down")
        uvicorn_server.should_exit = True
        await grpc_server.stop(grace=5)

    try:
        await asyncio.gather(
            uvicorn_server.serve(),
            grpc_server.wait_for_termination(),
            shutdown_watcher(),
        )
    finally:
        await auth_channel.close()
        await course_channel.close()
        await qdrant_client.close()
        await db_pool.close()


def _install_signal_handlers(stop: asyncio.Event) -> None:
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, stop.set)
        except NotImplementedError:
            pass


if __name__ == "__main__":
    asyncio.run(main())
