import logging
from pathlib import Path

import pdfplumber
from docx import Document as DocxDocument
from pptx import Presentation

from app.domain.errors import DocumentExtractionError

logger = logging.getLogger(__name__)

SUPPORTED_EXTENSIONS = {"pdf", "docx", "pptx", "txt", "md"}


def normalize_extension(document_url: str) -> str:
    """Extension of a document URL, without the dot and without query params.

    Presigned SeaweedFS URLs carry a SigV4 query string, so `.suffix` on the raw
    URL would return something like ".pdf?X-Amz-Algorithm=AWS4-HMAC-SHA256".
    """
    path = document_url.split("?", 1)[0]
    return Path(path).suffix.lower().lstrip(".")


def extract_text(file_path: str, ext: str) -> str:
    ext = ext.lower().lstrip(".")

    try:
        if ext == "pdf":
            return _extract_pdf(file_path)
        if ext == "docx":
            return _extract_docx(file_path)
        if ext == "pptx":
            return _extract_pptx(file_path)
        return _extract_plain(file_path)
    except DocumentExtractionError:
        raise
    except Exception as exc:  # noqa: BLE001 - parser libs raise varied errors
        raise DocumentExtractionError(f"failed to parse .{ext}: {exc}") from exc


def _extract_pdf(file_path: str) -> str:
    with pdfplumber.open(file_path) as pdf:
        return "\n".join(page.extract_text() or "" for page in pdf.pages)


def _extract_docx(file_path: str) -> str:
    doc = DocxDocument(file_path)
    parts = [p.text for p in doc.paragraphs]
    for table in doc.tables:
        for row in table.rows:
            parts.extend(cell.text for cell in row.cells)
    return "\n".join(p for p in parts if p.strip())


def _extract_pptx(file_path: str) -> str:
    prs = Presentation(file_path)
    return "\n".join(
        shape.text
        for slide in prs.slides
        for shape in slide.shapes
        if shape.has_text_frame and shape.text.strip()
    )


def _extract_plain(file_path: str) -> str:
    with open(file_path, encoding="utf-8", errors="replace") as f:
        return f.read()
