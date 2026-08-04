CHUNK_SIZE = 500
CHUNK_OVERLAP = 50


def chunk_text(text: str) -> list[str]:
    if not text or not text.strip():
        return []

    chunks: list[str] = []
    start = 0
    stride = CHUNK_SIZE - CHUNK_OVERLAP

    while start < len(text):
        chunk = text[start : start + CHUNK_SIZE].strip()
        if chunk:
            chunks.append(chunk)
        start += stride

    return chunks
