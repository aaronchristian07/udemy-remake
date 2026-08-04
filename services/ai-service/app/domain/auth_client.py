from typing import Protocol

from .schemas import UserContext


class AuthClient(Protocol):
    async def validate_token(self, access_token: str) -> UserContext | None:
        ...
