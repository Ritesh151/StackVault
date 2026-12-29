"""MongoDB project repository with search, filtering, sorting, and pagination."""

import math
import re
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from pymongo import ASCENDING, DESCENDING
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.collation import Collation
from pymongo.errors import DuplicateKeyError

from app.core.exceptions import ConflictError
from app.database.indexes import PROJECTS_COLLECTION
from app.schemas.project import ProjectSort, ProjectStatus


class ProjectRepository:
    """Async MongoDB repository for software project documents."""

    _NAME_COLLATION = Collation(locale="en", strength=2)

    def __init__(self, database: AsyncDatabase) -> None:
        self._collection = database[PROJECTS_COLLECTION]

    async def slug_exists(
        self, slug: str, *, exclude_id: ObjectId | None = None
    ) -> bool:
        query: dict[str, Any] = {"slug": slug}
        if exclude_id is not None:
            query["_id"] = {"$ne": exclude_id}
        doc = await self._collection.find_one(query, projection={"_id": 1})
        return doc is not None

    async def create_project(self, doc: dict[str, Any]) -> dict[str, Any]:
        try:
            result = await self._collection.insert_one(doc)
        except DuplicateKeyError as exc:
            raise ConflictError(
                message="A project with this slug already exists.",
                code="PROJECT_SLUG_EXISTS",
            ) from exc
        created = await self._collection.find_one({"_id": result.inserted_id})
        if created is None:
            raise RuntimeError("Inserted project document could not be retrieved.")
        return created

    async def find_by_id(self, project_id: str) -> dict[str, Any] | None:
        try:
            object_id = ObjectId(project_id)
        except (InvalidId, TypeError):
            return None
        return await self._collection.find_one({"_id": object_id})

    async def update_project(
        self, project_id: ObjectId, update_fields: dict[str, Any]
    ) -> dict[str, Any] | None:
        try:
            await self._collection.update_one(
                {"_id": project_id},
                {"$set": update_fields},
            )
        except DuplicateKeyError as exc:
            raise ConflictError(
                message="A project with this slug already exists.",
                code="PROJECT_SLUG_EXISTS",
            ) from exc
        return await self._collection.find_one({"_id": project_id})

    async def delete_project(self, project_id: ObjectId) -> bool:
        result = await self._collection.delete_one({"_id": project_id})
        return result.deleted_count > 0

    async def count_by_image_url(
        self, image_url: str, *, exclude_id: ObjectId | None = None
    ) -> int:
        query: dict[str, Any] = {"image_url": image_url}
        if exclude_id is not None:
            query["_id"] = {"$ne": exclude_id}
        return await self._collection.count_documents(query)

    async def list_projects(
        self,
        *,
        owner_id: ObjectId | None,
        search: str | None = None,
        status: ProjectStatus | None = None,
        frontend_tech: str | None = None,
        backend_tech: str | None = None,
        database_tech: str | None = None,
        sort: ProjectSort = "newest",
        page: int = 1,
        page_size: int = 12,
    ) -> dict[str, Any]:
        base_scope: dict[str, Any] = {}
        if owner_id is not None:
            base_scope["created_by"] = owner_id

        query: dict[str, Any] = dict(base_scope)
        and_clauses: list[dict[str, Any]] = []

        if search and search.strip():
            escaped = re.escape(search.strip())
            pattern = {"$regex": escaped, "$options": "i"}
            and_clauses.append(
                {
                    "$or": [
                        {"name": pattern},
                        {"description": pattern},
                        {"category": pattern},
                        {"tags": pattern},
                        {"technologies.frontend": pattern},
                        {"technologies.backend": pattern},
                        {"technologies.database": pattern},
                        {"technologies.additional": pattern},
                    ]
                }
            )

        if status:
            and_clauses.append({"status": status})

        if frontend_tech and frontend_tech.strip():
            and_clauses.append(
                {
                    "technologies.frontend": {
                        "$regex": f"^{re.escape(frontend_tech.strip())}$",
                        "$options": "i",
                    }
                }
            )

        if backend_tech and backend_tech.strip():
            and_clauses.append(
                {
                    "technologies.backend": {
                        "$regex": f"^{re.escape(backend_tech.strip())}$",
                        "$options": "i",
                    }
                }
            )

        if database_tech and database_tech.strip():
            and_clauses.append(
                {
                    "technologies.database": {
                        "$regex": f"^{re.escape(database_tech.strip())}$",
                        "$options": "i",
                    }
                }
            )

        if and_clauses:
            query["$and"] = and_clauses

        total_filtered = await self._collection.count_documents(query)
        total_pages = max(1, math.ceil(total_filtered / page_size))
        effective_page = min(page, total_pages)
        skip = (effective_page - 1) * page_size

        if sort == "oldest":
            sort_spec = [("created_at", ASCENDING), ("_id", ASCENDING)]
        elif sort == "alphabetical":
            sort_spec = [("name", ASCENDING), ("_id", ASCENDING)]
        else:
            sort_spec = [("created_at", DESCENDING), ("_id", DESCENDING)]

        cursor = self._collection.find(query)
        if sort == "alphabetical":
            cursor = cursor.collation(self._NAME_COLLATION)
        cursor = cursor.sort(sort_spec).skip(skip).limit(page_size)
        items = await cursor.to_list(length=page_size)

        total_projects = await self._collection.count_documents(base_scope)
        active_projects = await self._collection.count_documents(
            {**base_scope, "status": "Active"}
        )
        archived_projects = await self._collection.count_documents(
            {**base_scope, "status": "Archived"}
        )

        frontend_opts = sorted(
            str(v)
            for v in await self._collection.distinct(
                "technologies.frontend", filter=base_scope
            )
            if v
        )
        backend_opts = sorted(
            str(v)
            for v in await self._collection.distinct(
                "technologies.backend", filter=base_scope
            )
            if v
        )
        database_opts = sorted(
            str(v)
            for v in await self._collection.distinct(
                "technologies.database", filter=base_scope
            )
            if v
        )

        return {
            "items": items,
            "total": total_filtered,
            "page": effective_page,
            "page_size": page_size,
            "total_pages": total_pages,
            "stats": {
                "total_projects": total_projects,
                "active_projects": active_projects,
                "archived_projects": archived_projects,
            },
            "available_filters": {
                "frontend": frontend_opts,
                "backend": backend_opts,
                "database": database_opts,
            },
        }
