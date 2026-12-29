"""MongoDB repository for project and credential audit logs."""

from datetime import UTC, datetime
from typing import Any

from bson import ObjectId
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase

from app.database.indexes import PROJECT_AUDIT_LOGS_COLLECTION


class AuditLogRepository:
    """Async repository for immutable project_audit_logs records."""

    def __init__(self, database: AsyncDatabase) -> None:
        self._collection = database[PROJECT_AUDIT_LOGS_COLLECTION]

    async def record(
        self,
        *,
        project_id: ObjectId,
        action: str,
        performed_by: ObjectId,
        performed_by_email: str,
        credential_id: ObjectId | None = None,
        metadata: dict[str, str] | None = None,
    ) -> None:
        await self._collection.insert_one(
            {
                "project_id": project_id,
                "credential_id": credential_id,
                "action": action,
                "performed_by": performed_by,
                "performed_by_email": performed_by_email,
                "metadata": metadata or {},
                "timestamp": datetime.now(UTC),
            }
        )

    async def list_for_project(
        self, project_id: ObjectId, limit: int = 30
    ) -> list[dict[str, Any]]:
        cursor = (
            self._collection.find({"project_id": project_id})
            .sort([("timestamp", DESCENDING), ("_id", DESCENDING)])
            .limit(limit)
        )
        return await cursor.to_list(length=limit)

    async def delete_all_for_project(self, project_id: ObjectId) -> int:
        result = await self._collection.delete_many({"project_id": project_id})
        return result.deleted_count
