"""FastAPI dependency injection helpers for API v1."""

from fastapi import Depends, Request
from fastapi.security import APIKeyCookie, HTTPAuthorizationCredentials, HTTPBearer
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import Settings, get_settings
from app.core.exceptions import AuthenticationError
from app.database.client import db_manager
from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.credential_repository import CredentialRepository
from app.repositories.project_repository import ProjectRepository
from app.repositories.session_repository import SessionRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserPublic
from app.services.auth_service import AuthService
from app.services.credential_service import CredentialService
from app.services.dashboard_service import DashboardService
from app.services.project_service import ProjectService

_cookie_scheme = APIKeyCookie(name="access_token", auto_error=False)
_bearer_scheme = HTTPBearer(auto_error=False)


def get_database() -> AsyncDatabase:
    """Provide the active MongoDB database instance."""
    return db_manager.get_database()


def get_user_repository(
    database: AsyncDatabase = Depends(get_database),
) -> UserRepository:
    """Provide UserRepository bound to the active database."""
    return UserRepository(database)


def get_session_repository(
    database: AsyncDatabase = Depends(get_database),
) -> SessionRepository:
    """Provide SessionRepository bound to the active database."""
    return SessionRepository(database)


def get_project_repository(
    database: AsyncDatabase = Depends(get_database),
) -> ProjectRepository:
    """Provide ProjectRepository bound to the active database."""
    return ProjectRepository(database)


def get_credential_repository(
    database: AsyncDatabase = Depends(get_database),
) -> CredentialRepository:
    """Provide CredentialRepository bound to the active database."""
    return CredentialRepository(database)


def get_audit_log_repository(
    database: AsyncDatabase = Depends(get_database),
) -> AuditLogRepository:
    """Provide AuditLogRepository bound to the active database."""
    return AuditLogRepository(database)


def get_auth_service(
    user_repository: UserRepository = Depends(get_user_repository),
    session_repository: SessionRepository = Depends(get_session_repository),
    settings: Settings = Depends(get_settings),
) -> AuthService:
    """Provide AuthService instance."""
    return AuthService(
        user_repository=user_repository,
        session_repository=session_repository,
        settings=settings,
    )


def get_dashboard_service(
    user_repository: UserRepository = Depends(get_user_repository),
    session_repository: SessionRepository = Depends(get_session_repository),
    database: AsyncDatabase = Depends(get_database),
) -> DashboardService:
    """Provide DashboardService instance."""
    return DashboardService(
        user_repository=user_repository,
        session_repository=session_repository,
        database=database,
    )


def get_project_service(
    project_repository: ProjectRepository = Depends(get_project_repository),
    credential_repository: CredentialRepository = Depends(get_credential_repository),
    audit_repository: AuditLogRepository = Depends(get_audit_log_repository),
    user_repository: UserRepository = Depends(get_user_repository),
    settings: Settings = Depends(get_settings),
) -> ProjectService:
    """Provide ProjectService instance."""
    return ProjectService(
        project_repository=project_repository,
        credential_repository=credential_repository,
        audit_repository=audit_repository,
        user_repository=user_repository,
        settings=settings,
    )


def get_credential_service(
    credential_repository: CredentialRepository = Depends(get_credential_repository),
    audit_repository: AuditLogRepository = Depends(get_audit_log_repository),
    user_repository: UserRepository = Depends(get_user_repository),
    project_service: ProjectService = Depends(get_project_service),
    settings: Settings = Depends(get_settings),
) -> CredentialService:
    """Provide CredentialService instance."""
    return CredentialService(
        credential_repository=credential_repository,
        audit_repository=audit_repository,
        user_repository=user_repository,
        project_service=project_service,
        settings=settings,
    )


def extract_access_token(
    request: Request,
    settings: Settings,
    cookie_token: str | None = None,
    bearer_creds: HTTPAuthorizationCredentials | None = None,
) -> str | None:
    """Extract JWT token from configured HttpOnly cookie or optional Bearer header."""
    raw_cookie = request.cookies.get(settings.COOKIE_NAME) or cookie_token
    if raw_cookie:
        return raw_cookie
    if bearer_creds and bearer_creds.scheme.lower() == "bearer":
        return bearer_creds.credentials
    return None


async def get_current_user(
    request: Request,
    cookie_token: str | None = Depends(_cookie_scheme),
    bearer_creds: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    auth_service: AuthService = Depends(get_auth_service),
    settings: Settings = Depends(get_settings),
) -> UserPublic:
    """Authenticate the incoming request and return the active user."""
    token = extract_access_token(request, settings, cookie_token, bearer_creds)
    if not token:
        raise AuthenticationError(
            message="Authentication credentials were not provided.",
            code="AUTHENTICATION_REQUIRED",
        )
    return await auth_service.verify_session_token(token)
