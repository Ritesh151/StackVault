"""Database collection names and idempotent index initialization."""

from pymongo import ASCENDING, DESCENDING, IndexModel
from pymongo.asynchronous.database import AsyncDatabase

USERS_COLLECTION = "users"
SESSIONS_COLLECTION = "sessions"
PROJECTS_COLLECTION = "projects"
PROJECT_CREDENTIALS_COLLECTION = "project_credentials"
PROJECT_AUDIT_LOGS_COLLECTION = "project_audit_logs"


async def ensure_indexes(database: AsyncDatabase) -> None:
    """Create required MongoDB indexes idempotently."""
    await database[USERS_COLLECTION].create_indexes(
        [
            IndexModel(
                [("email", ASCENDING)],
                name="uniq_users_email",
                unique=True,
            ),
            IndexModel(
                [("role", ASCENDING)],
                name="idx_users_role",
            ),
        ]
    )

    await database[SESSIONS_COLLECTION].create_indexes(
        [
            IndexModel(
                [("jti", ASCENDING)],
                name="uniq_sessions_jti",
                unique=True,
            ),
            IndexModel(
                [("user_id", ASCENDING)],
                name="idx_sessions_user_id",
            ),
            IndexModel(
                [("expires_at", ASCENDING)],
                name="ttl_sessions_expires_at",
                expireAfterSeconds=0,
            ),
        ]
    )

    await database[PROJECTS_COLLECTION].create_indexes(
        [
            IndexModel(
                [("slug", ASCENDING)],
                name="uniq_projects_slug",
                unique=True,
            ),
            IndexModel(
                [("created_by", ASCENDING), ("updated_at", DESCENDING)],
                name="idx_projects_owner_updated",
            ),
            IndexModel(
                [("status", ASCENDING)],
                name="idx_projects_status",
            ),
            IndexModel(
                [("name", ASCENDING)],
                name="idx_projects_name",
            ),
            IndexModel(
                [("technologies.frontend", ASCENDING)],
                name="idx_projects_tech_frontend",
            ),
            IndexModel(
                [("technologies.backend", ASCENDING)],
                name="idx_projects_tech_backend",
            ),
            IndexModel(
                [("technologies.database", ASCENDING)],
                name="idx_projects_tech_database",
            ),
        ]
    )

    await database[PROJECT_CREDENTIALS_COLLECTION].create_indexes(
        [
            IndexModel(
                [("project_id", ASCENDING), ("updated_at", DESCENDING)],
                name="idx_credentials_project_updated",
            ),
        ]
    )

    await database[PROJECT_AUDIT_LOGS_COLLECTION].create_indexes(
        [
            IndexModel(
                [("project_id", ASCENDING), ("timestamp", DESCENDING)],
                name="idx_audit_project_timestamp",
            ),
        ]
    )
