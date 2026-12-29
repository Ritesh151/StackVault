"""Dashboard overview aggregation service."""

from datetime import UTC, datetime

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from app.repositories.session_repository import SessionRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserPublic
from app.schemas.dashboard import (
    AccountSummary,
    DashboardOverviewData,
    ModuleStatusItem,
)


class DashboardService:
    """Builds dashboard overview payloads from real MongoDB records."""

    def __init__(
        self,
        *,
        user_repository: UserRepository,
        session_repository: SessionRepository,
        database: AsyncDatabase,
    ) -> None:
        self._user_repo = user_repository
        self._session_repo = session_repository
        self._database = database

    async def get_overview(self, current_user: UserPublic) -> DashboardOverviewData:
        """Aggregate authenticated user, real session counts, and module registry."""
        user_oid = ObjectId(current_user.id)
        active_sessions = await self._session_repo.count_active_sessions_for_user(
            user_oid
        )
        registered_users = (
            await self._user_repo.count_users()
            if current_user.role == "admin"
            else None
        )

        db_connected = True
        try:
            ping_res = await self._database.command("ping")
            db_connected = bool(ping_res.get("ok") == 1)
        except PyMongoError:
            db_connected = False

        modules = [
            ModuleStatusItem(
                key="dashboard",
                name="Dashboard",
                route="/dashboard",
                status="active",
                description="Workspace overview, authenticated account state, and system status.",
            ),
            ModuleStatusItem(
                key="project-management",
                name="Project Management",
                route="/project-management",
                status="active",
                description="Project portfolio, infrastructure registry, and encrypted credential vault.",
            ),
            ModuleStatusItem(
                key="settings",
                name="Settings",
                route="/settings",
                status="coming_soon",
                description="Workspace preferences, security controls, and system configuration.",
            ),
        ]

        return DashboardOverviewData(
            user=current_user,
            server_time=datetime.now(UTC),
            system_status="operational" if db_connected else "degraded",
            database_connected=db_connected,
            modules=modules,
            account=AccountSummary(
                role=current_user.role,
                account_status="Active" if current_user.is_active else "Inactive",
                active_sessions=active_sessions,
                registered_users=registered_users,
                member_since=current_user.created_at,
            ),
            recent_activity=[],
        )
