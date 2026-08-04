import asyncio
import json
import logging
from typing import Any, AsyncIterator

import google.generativeai as genai

from app.domain.errors import LLMUnavailableError

logger = logging.getLogger(__name__)


class GeminiClient:
    def __init__(self, model_name: str, concurrency_limit: int) -> None:
        self._model_name = model_name
        self._semaphore = asyncio.Semaphore(concurrency_limit)

    async def generate_stream(self, prompt: str) -> AsyncIterator[str]:
        model = genai.GenerativeModel(self._model_name)

        async with self._semaphore:
            try:
                response = await model.generate_content_async(prompt, stream=True)
                async for chunk in response:
                    if chunk.text:
                        yield chunk.text
            except Exception as exc:  # noqa: BLE001 - SDK raises a wide surface
                logger.warning("gemini stream failed: %s", exc)
                raise LLMUnavailableError(str(exc)) from exc

    async def generate_json(
        self, prompt: str, response_schema: dict[str, Any]
    ) -> dict[str, Any]:
        model = genai.GenerativeModel(
            self._model_name,
            generation_config={
                "response_mime_type": "application/json",
                "response_schema": response_schema,
            },
        )

        async with self._semaphore:
            try:
                response = await model.generate_content_async(prompt)
                return json.loads(response.text)
            except Exception as exc:  # noqa: BLE001
                logger.warning("gemini json generation failed: %s", exc)
                raise LLMUnavailableError(str(exc)) from exc
