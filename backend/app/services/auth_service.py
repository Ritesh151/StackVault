"""Authentication business logic service."""

from datetime import datetime

import jwt
from jwt import InvalidTokenError

from app.core.config import Settings
from app.core.exceptions import AuthenticationError, ForbiddenError
from app.core.security import (
    create_access_token,
    decode_access_token,
    verify_dummy_password,
    verify_password,
)
from app.models.user import serialize_user_doc
from app.repositories.session_repository import SessionRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserPublic


class AuthService:
    """Handles credential authentication, session verification, and logout."""

    def __init__(
        self,
        *,
        user_repository: UserRepository,
        session_repository: SessionRepository,
        settings: Settings,
    ) -> None:
        self._user_repo = user_repository
        self._session_repo = session_repository
        self._settings = settings

    async def login(
        self, *, email: str, password: str
    ) -> tuple[UserPublic, str, datetime]:
        """Authenticate user credentials, persist session, and issue JWT token."""
        user_doc = await self._user_repo.find_by_email(email)
        if user_doc is None:
            verify_dummy_password()
            raise AuthenticationError(
                message="Invalid email or password.",
                code="INVALID_CREDENTIALS",
            )

        if not verify_password(password, user_doc["password_hash"]):
            raise AuthenticationError(
                message="Invalid email or password.",
                code="INVALID_CREDENTIALS",
            )

        if not user_doc.get("is_active", True):
            raise ForbiddenError(
                message="This account is currently disabled.",
                code="ACCOUNT_DISABLED",
            )

        token, jti, expires_at = create_access_token(
            subject=str(user_doc["_id"]),
            role=user_doc["role"],
            settings=self._settings,
        )
        await self._session_repo.create_session(
            jti=jti,
            user_id=user_doc["_id"],
            expires_at=expires_at,
        )
        user_public = UserPublic.model_validate(serialize_user_doc(user_doc))
        return user_public, token, expires_at

    async def verify_session_token(self, token: str) -> UserPublic:
        """Validate JWT, verify session is active in MongoDB, and return user."""
        payload = decode_access_token(token, self._settings)
        if payload is None:
            raise AuthenticationError(
                message="Invalid or expired authentication token.",
                code="INVALID_TOKEN",
            )

        jti = payload["jti"]
        is_active_session = await self._session_repo.is_session_active(jti)
        if not is_active_session:
            raise AuthenticationError(
                message="Authentication session is expired or has been logged out.",
                code="SESSION_REVOKED",
            )

        user_doc = await self._user_repo.find_by_id(payload["sub"])
        if user_doc is None:
            raise AuthenticationError(
                message="Authenticated user account no longer exists.",
                code="USER_NOT_FOUND",
            )

        if not user_doc.get("is_active", True):
            raise ForbiddenError(
                message="This account is currently disabled.",
                code="ACCOUNT_DISABLED",
            )

        return UserPublic.model_validate(serialize_user_doc(user_doc))

    async def logout(self, token: str | None) -> None:
        """Revoke the session associated with the provided token, if valid."""
        if not token:
            return

        try:
            payload = jwt.decode(
                token,
                self._settings.JWT_SECRET_KEY,
                algorithms=[self._settings.JWT_ALGORITHM],
                options={
                    "verify_exp": False,
                    "require": ["jti", "type"],
                },
            )
        except InvalidTokenError:
            return

        jti = payload.get("jti")
        if payload.get("type") == "access" and isinstance(jti, str) and jti:
            await self._session_repo.revoke_session(jti)
