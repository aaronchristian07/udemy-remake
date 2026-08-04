import logging

import grpc

from app.domain.schemas import UserContext
from app.delivery.grpc.pb import auth_pb2, auth_pb2_grpc

logger = logging.getLogger(__name__)


class AuthGRPCClient:
    def __init__(self, channel: grpc.aio.Channel) -> None:
        self._stub = auth_pb2_grpc.AuthServiceStub(channel)

    async def validate_token(self, access_token: str) -> UserContext | None:
        try:
            response = await self._stub.ValidateToken(
                auth_pb2.ValidateTokenRequest(access_token=access_token)
            )
        except grpc.aio.AioRpcError as exc:
            logger.warning("ValidateToken rpc failed: %s", exc.code())
            return None

        if not response.valid:
            return None
        return UserContext(user_id=response.user_id, role=response.role)
