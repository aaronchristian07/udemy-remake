import logging
from typing import Any, AsyncIterator

from app.domain.catalog_repository import CatalogRepository
from app.domain.errors import LLMUnavailableError
from app.domain.llm_client import LLMClient
from app.domain.schemas import CourseSummary, RecommendResult
from app.domain.session_repository import SessionRepository

from .prompt_templates import build_recommend_prompt

logger = logging.getLogger(__name__)

HISTORY_LIMIT = 10
MAX_RECOMMENDATIONS = 3

RECOMMEND_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "reply": {
            "type": "string",
            "description": "Conversational answer for the student.",
        },
        "recommended_course_ids": {
            "type": "array",
            "items": {"type": "integer"},
            "description": (
                "0 to 3 course_id values chosen from the provided catalog. "
                "Empty array if nothing fits."
            ),
        },
    },
    "required": ["reply", "recommended_course_ids"],
}

_UNAVAILABLE_MESSAGE = "The recommendation assistant is temporarily unavailable."
_EMPTY_CATALOG_MESSAGE = (
    "There are no published courses in the catalog yet, so I don't have anything "
    "to recommend right now."
)


class RecommendUsecase:
    def __init__(
        self,
        catalog_repo: CatalogRepository,
        session_repo: SessionRepository,
        llm: LLMClient,
    ) -> None:
        self._catalog_repo = catalog_repo
        self._session_repo = session_repo
        self._llm = llm

    async def recommend_stream(
        self, user_id: int, message: str, session_id: str
    ) -> AsyncIterator[str | RecommendResult]:
        """Yield reply text incrementally, then one terminal RecommendResult.

        The caller decides how to frame these as SSE frames.
        """
        catalog = await self._catalog_repo.get_catalog()
        if not catalog:
            yield _EMPTY_CATALOG_MESSAGE
            yield RecommendResult(reply=_EMPTY_CATALOG_MESSAGE, course_ids=[])
            return

        history = await self._session_repo.get_recent_messages(
            session_id, limit=HISTORY_LIMIT
        )
        prompt = build_recommend_prompt(catalog, history, message)

        try:
            parsed = await self._llm.generate_json(prompt, RECOMMEND_SCHEMA)
        except LLMUnavailableError:
            yield _UNAVAILABLE_MESSAGE
            yield RecommendResult(reply="", course_ids=[])
            return

        reply = str(parsed.get("reply", "")).strip()
        course_ids = self._validate_ids(parsed.get("recommended_course_ids", []), catalog)
        
        words = reply.split(" ")
        for i, word in enumerate(words):
            yield word + (" " if i < len(words) - 1 else "")

        yield RecommendResult(reply=reply, course_ids=course_ids)

    @staticmethod
    def _validate_ids(raw_ids: Any, catalog: list[CourseSummary]) -> list[int]:
        valid = {c.course_id for c in catalog}
        seen: set[int] = set()
        result: list[int] = []

        if not isinstance(raw_ids, list):
            return result

        for candidate in raw_ids:
            if not isinstance(candidate, int) or isinstance(candidate, bool):
                continue
            if candidate not in valid:
                logger.info("dropped hallucinated course_id %s", candidate)
                continue
            if candidate in seen:
                continue
            seen.add(candidate)
            result.append(candidate)
            if len(result) >= MAX_RECOMMENDATIONS:
                break

        return result
