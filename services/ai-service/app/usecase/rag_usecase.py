import logging
from typing import AsyncIterator

from app.domain.course_client import CourseClient
from app.domain.encoder import Encoder
from app.domain.errors import LLMUnavailableError
from app.domain.llm_client import LLMClient
from app.domain.session_repository import SessionRepository
from app.domain.vector_repository import VectorRepository

from .prompt_templates import build_rag_prompt

logger = logging.getLogger(__name__)

RETRIEVAL_LIMIT = 5
HISTORY_LIMIT = 10

_UNAVAILABLE_MESSAGE = (
    "The AI assistant is temporarily unavailable. Please try again in a moment."
)
_EMPTY_MESSAGE = (
    "I couldn't generate a response. Please try rephrasing your question."
)


class RAGUsecase:
    def __init__(
        self,
        encoder: Encoder,
        vector_repo: VectorRepository,
        session_repo: SessionRepository,
        llm: LLMClient,
        course_client: CourseClient,
    ) -> None:
        self._encoder = encoder
        self._vector_repo = vector_repo
        self._session_repo = session_repo
        self._llm = llm
        self._course_client = course_client

    async def answer_question_stream(
        self, course_id: int, question: str, session_id: str
    ) -> AsyncIterator[str]:
        query_vectors = await self._encoder.encode([question])
        hits = await self._vector_repo.search(
            course_id, query_vectors[0], limit=RETRIEVAL_LIMIT
        )
        context_chunks = [h.chunk for h in hits]

        course = await self._course_client.get_course_summary(course_id)

        history = await self._session_repo.get_recent_messages(
            session_id, limit=HISTORY_LIMIT
        )
        prompt = build_rag_prompt(course, context_chunks, history, question)

        produced_output = False
        try:
            async for token in self._llm.generate_stream(prompt):
                produced_output = True
                yield token
        except LLMUnavailableError:
            yield ("\n\n" if produced_output else "") + _UNAVAILABLE_MESSAGE
            return

        if not produced_output:
            yield _EMPTY_MESSAGE
