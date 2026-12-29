"""Session repository for server-side JWT tracking and revocation."""

from datetime import UTC, datetime

from bson import ObjectId
from pymongo.asynchronous.database import AsyncDatabase

from app.database.indexes import SESSIONS_COLLECTION


class SessionRepository:
    """Async repository for active and revoked authentication sessions."""

    def __init__(self, database: AsyncDatabase) -> None:
        self._collection = database[SESSIONS_COLLECTION]

    async def create_session(
        self,
        *,
        jti: str,
        user_id: ObjectId,
        expires_at: datetime,
    ) -> None:
        """Persist a newly issued JWT session in MongoDB."""
        now = datetime.now(UTC)
        await self._collection.insert_one(
            {
                "jti": jti,
                "user_id": user_id,
                "is_revoked": False,
                "revoked_at": None,
                "created_at": now,
                "expires_at": expires_at,
            }
        )

    async def is_session_active(self, jti: str) -> bool:
        """Verify that the session exists, is not revoked, and has not expired."""
        now = datetime.now(UTC)
        doc = await self._collection.find_one(
            {
                "jti": jti,
                "is_revoked": False,
                "expires_at": {"$gt": now},
            },
            projection={"_id": 1},
        )
        return doc is not None

    async def revoke_session(self, jti: str) -> bool:
        """Mark a session as revoked so its JWT can no longer be used."""
        now = datetime.now(UTC)
        result = await self._collection.update_one(
            {"jti": jti, "is_revoked": False},
            {"$set": {"is_revoked": True, "revoked_at": now}},
        )
        return result.modified_count > 0

    async def count_active_sessions_for_user(self, user_id: ObjectId) -> int:
        """Count currently active, unrevoked sessions for a given user."""
        now = datetime.now(UTC)
        return await self._collection.count_documents(
            {
                "user_id": user_id,
                "is_revoked": False,
                "expires_at": {"$gt": now},
            }
        )
