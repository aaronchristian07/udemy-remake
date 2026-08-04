class NotEnrolledError(Exception):
    """Caller is neither enrolled in the course nor its lecturer."""


class SessionNotFoundError(Exception):
    """No AI session exists with the given id."""


class UnauthorizedError(Exception):
    """Session exists but belongs to a different user."""


class DocumentExtractionError(Exception):
    """Document could not be downloaded or parsed into text."""


class LLMUnavailableError(Exception):
    """Generative model call failed — quota exhausted, timeout, or blocked."""
