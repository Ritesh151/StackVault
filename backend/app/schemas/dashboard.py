"""Dashboard overview schemas."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel

from app.schemas.auth import UserPublic


class ModuleStatusItem(BaseModel):
    """Metadata describing an application module and its availability."""

    key: str
    name: str
    route: str
    status: Literal["active", "coming_soon"]
    description: str


class AccountSummary(BaseModel):
    """Real account metrics derived from MongoDB records."""

    role: str
    account_status: Literal["Active", "Inactive"]
    active_sessions: int
    registered_users: int | None = None
    member_since: datetime


class DashboardOverviewData(BaseModel):
    """Payload returned by GET /api/v1/dashboard/overview."""

    user: UserPublic
    server_time: datetime
    system_status: Literal["operational", "degraded"]
    database_connected: bool
    modules: list[ModuleStatusItem]
    account: AccountSummary
    recent_activity: list[dict[str, Any]]
