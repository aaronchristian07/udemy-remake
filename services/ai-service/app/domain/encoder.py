from typing import Protocol


class Encoder(Protocol):
    async def encode(self, texts: list[str]) -> list[list[float]]:
        ...

    @property
    def vector_size(self) -> int:
        ...
