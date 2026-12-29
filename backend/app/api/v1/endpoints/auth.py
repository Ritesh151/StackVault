"""Authentication endpoints: login, logout, and current user."""

from fastapi import APIRouter, Depends, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.api.v1.dependencies import (
    extract_access_token,
    get_auth_service,
    get_current_user,
)
from app.core.config import Settings, get_settings
from app.core.responses import success_response
from app.schemas.auth import AuthUserData, LoginRequest, UserPublic
from app.schemas.common import ApiResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])
_optional_bearer = HTTPBearer(auto_error=False)


@router.post(
    "/login",
    response_model=ApiResponse[AuthUserData],
    status_code=status.HTTP_200_OK,
    summary="Authenticate user and issue HttpOnly session cookie",
)
async def login(
    payload: LoginRequest,
    response: Response,
    auth_service: AuthService = Depends(get_auth_service),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Verify email and password, persist session, and set HttpOnly JWT cookie."""
    user, token, _expires_at = await auth_service.login(
        email=str(payload.email),
        password=payload.password,
    )

    response.set_cookie(
        key=settings.COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.cookie_secure_effective,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
        domain=settings.COOKIE_DOMAIN,
    )

    return success_response(
        message="Authentication successful.",
        data=AuthUserData(user=user).model_dump(mode="json"),
    )


@router.post(
    "/logout",
    response_model=ApiResponse[None],
    status_code=status.HTTP_200_OK,
    summary="Invalidate current session and clear authentication cookie",
)
async def logout(
    request: Request,
    response: Response,
    bearer_creds: HTTPAuthorizationCredentials | None = Depends(_optional_bearer),
    auth_service: AuthService = Depends(get_auth_service),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Revoke active JWT session in MongoDB and remove HttpOnly cookie."""
    token = extract_access_token(request, settings, bearer_creds=bearer_creds)
    await auth_service.logout(token)

    response.delete_cookie(
        key=settings.COOKIE_NAME,
        path="/",
        domain=settings.COOKIE_DOMAIN,
        httponly=True,
        samesite=settings.COOKIE_SAMESITE,
        secure=settings.cookie_secure_effective,
    )

    return success_response(message="Logged out successfully.", data=None)


@router.get(
    "/me",
    response_model=ApiResponse[AuthUserData],
    status_code=status.HTTP_200_OK,
    summary="Retrieve currently authenticated user profile",
)
async def read_current_user(
    current_user: UserPublic = Depends(get_current_user),
) -> dict:
    """Return authenticated user information without sensitive credentials."""
    return success_response(
        message="Authenticated user retrieved.",
        data=AuthUserData(user=current_user).model_dump(mode="json"),
    )
