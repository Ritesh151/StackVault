"""Idempotent initial administrator account seeding service."""

from typing import Literal

from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import Settings
from app.core.security import hash_password
from app.database.indexes import ensure_indexes
from app.models.user import new_user_document
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserCreate


async def seed_initial_admin(
    *,
    database: AsyncDatabase,
    settings: Settings,
    reset_password: bool = False,
) -> Literal["created", "updated", "already_exists"]:
    """Validate env credentials, ensure indexes, and create or verify initial admin."""
    if not settings.ADMIN_EMAIL or not settings.ADMIN_PASSWORD:
        raise ValueError(
            "ADMIN_EMAIL and ADMIN_PASSWORD environment variables must be set."
        )

    validated = UserCreate(
        full_name=settings.ADMIN_FULL_NAME,
        email=settings.ADMIN_EMAIL,
        password=settings.ADMIN_PASSWORD,
        role="admin",
        is_active=True,
    )

    await ensure_indexes(database)
    user_repo = UserRepository(database)
    existing = await user_repo.find_by_email(str(validated.email))

    if existing is not None:
        if reset_password:
            await user_repo.update_admin_credentials(
                user_id=existing["_id"],
                password_hash=hash_password(validated.password),
                full_name=validated.full_name,
            )
            return "updated"
        return "already_exists"

    user_doc = new_user_document(
        full_name=validated.full_name,
        email=str(validated.email),
        password_hash=hash_password(validated.password),
        role="admin",
        is_active=True,
    )
    await user_repo.create_user(user_doc)
    return "created"
