from typing import Any, AsyncIterator, Protocol


class LLMClient(Protocol):
    def generate_stream(self, prompt: str) -> AsyncIterator[str]:
        ...

    async def generate_json(
        self, prompt: str, response_schema: dict[str, Any]
    ) -> dict[str, Any]:
        ...
