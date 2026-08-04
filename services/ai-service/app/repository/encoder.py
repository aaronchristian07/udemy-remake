import asyncio

from sentence_transformers import SentenceTransformer


class SentenceTransformerEncoder:
    def __init__(self, model: SentenceTransformer) -> None:
        self._model = model
        self._vector_size = model.get_sentence_embedding_dimension()

    @property
    def vector_size(self) -> int:
        return self._vector_size

    async def encode(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        vectors = await asyncio.to_thread(self._model.encode, texts)
        return vectors.tolist()
