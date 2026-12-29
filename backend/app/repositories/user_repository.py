"""User repository backed by MongoDB."""

from datetime import UTC, datetime
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.exceptions import ConflictError
from app.database.indexes import USERS_COLLECTION
from app.models.user import normalize_email


class UserRepository:
    """Async repository for user documents in MongoDB."""

    def __init__(self, database: AsyncDatabase) -> None:
        self._collection = database[USERS_COLLECTION]

    async def find_by_email(self, email: str) -> dict[str, Any] | None:
        """Fetch a user document by normalized email address."""
        return await self._collection.find_one({"email": normalize_email(email)})

    async def find_by_id(self, user_id: str) -> dict[str, Any] | None:
        """Fetch a user document by string ObjectId; return None if ID is malformed."""
        try:
            object_id = ObjectId(user_id)
        except (InvalidId, TypeError):
            return None
        return await self._collection.find_one({"_id": object_id})

    async def create_user(self, user_doc: dict[str, Any]) -> dict[str, Any]:
        """Insert a new user document, raising ConflictError on duplicate email."""
        try:
            result = await self._collection.insert_one(user_doc)
        except DuplicateKeyError as exc:
            raise ConflictError(
                message="A user with this email address already exists.",
                code="EMAIL_ALREADY_EXISTS",
            ) from exc

        created = await self._collection.find_one({"_id": result.inserted_id})
        if created is None:
            raise RuntimeError("Inserted user document could not be retrieved.")
        return created

    async def update_admin_credentials(
        self,
        *,
        user_id: ObjectId,
        password_hash: str,
        full_name: str,
    ) -> None:
        """Update an admin user's password hash, full name, and active status."""
        await self._collection.update_one(
            {"_id": user_id},
            {
                "$set": {
                    "full_name": full_name.strip(),
                    "password_hash": password_hash,
                    "role": "admin",
                    "is_active": True,
                    "updated_at": datetime.now(UTC),
                }
            },
        )

    async def count_users(self) -> int:
        """Return total number of registered user accounts."""
        return await self._collection.count_documents({})
