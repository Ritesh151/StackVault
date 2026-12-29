"""MongoDB repository for encrypted project credentials."""

from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from pymongo import DESCENDING
from pymongo.asynchronous.database import AsyncDatabase

from app.database.indexes import PROJECT_CREDENTIALS_COLLECTION


class CredentialRepository:
    """Async repository for project_credentials collection."""

    def __init__(self, database: AsyncDatabase) -> None:
        self._collection = database[PROJECT_CREDENTIALS_COLLECTION]

    async def create_credential(self, doc: dict[str, Any]) -> dict[str, Any]:
        result = await self._collection.insert_one(doc)
        created = await self._collection.find_one({"_id": result.inserted_id})
        if created is None:
            raise RuntimeError("Inserted credential document could not be retrieved.")
        return created

    async def list_for_project(self, project_id: ObjectId) -> list[dict[str, Any]]:
        cursor = self._collection.find({"project_id": project_id}).sort(
            [("updated_at", DESCENDING), ("_id", DESCENDING)]
        )
        return await cursor.to_list(length=200)

    async def find_by_id_and_project(
        self, credential_id: str, project_id: ObjectId
    ) -> dict[str, Any] | None:
        try:
            cred_oid = ObjectId(credential_id)
        except (InvalidId, TypeError):
            return None
        return await self._collection.find_one(
            {"_id": cred_oid, "project_id": project_id}
        )

    async def update_credential(
        self,
        credential_id: ObjectId,
        project_id: ObjectId,
        update_fields: dict[str, Any],
    ) -> dict[str, Any] | None:
        await self._collection.update_one(
            {"_id": credential_id, "project_id": project_id},
            {"$set": update_fields},
        )
        return await self._collection.find_one(
            {"_id": credential_id, "project_id": project_id}
        )

    async def delete_credential(
        self, credential_id: ObjectId, project_id: ObjectId
    ) -> bool:
        result = await self._collection.delete_one(
            {"_id": credential_id, "project_id": project_id}
        )
        return result.deleted_count > 0

    async def delete_all_for_project(self, project_id: ObjectId) -> int:
        result = await self._collection.delete_many({"project_id": project_id})
        return result.deleted_count

    async def count_by_project_ids(
        self, project_ids: list[ObjectId]
    ) -> dict[str, int]:
        if not project_ids:
            return {}
        pipeline = [
            {"$match": {"project_id": {"$in": project_ids}}},
            {"$group": {"_id": "$project_id", "count": {"$sum": 1}}},
        ]
        cursor = await self._collection.aggregate(pipeline)
        rows = await cursor.to_list(length=len(project_ids))
        return {str(row["_id"]): int(row["count"]) for row in rows}
