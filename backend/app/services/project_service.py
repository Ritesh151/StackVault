"""Business logic service for projects, DB URI encryption, and lifecycle actions."""

from datetime import UTC, datetime
from typing import Any

from bson import ObjectId

from app.core.config import Settings
from app.core.exceptions import (
    AuthenticationError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
)
from app.core.security import verify_password
from app.core.storage import delete_project_image_file
from app.core.vault_crypto import VaultCrypto, build_vault_aad, mask_mongodb_uri
from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.credential_repository import CredentialRepository
from app.repositories.project_repository import ProjectRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserPublic
from app.schemas.project import (
    ApplicationUrlsInput,
    ApplicationUrlsPublic,
    DbUriRevealData,
    ProjectAuditLogPublic,
    ProjectCreate,
    ProjectFilterOptions,
    ProjectListData,
    ProjectPublic,
    ProjectSort,
    ProjectStats,
    ProjectStatus,
    ProjectUpdate,
    ServerConfig,
    TechnicalNotes,
    TechnologyStack,
    slugify_project_name,
)


class ProjectService:
    """Handles CRUD, duplication, archiving, and encrypted DB URI management."""

    def __init__(
        self,
        *,
        project_repository: ProjectRepository,
        credential_repository: CredentialRepository,
        audit_repository: AuditLogRepository,
        user_repository: UserRepository,
        settings: Settings,
    ) -> None:
        self._project_repo = project_repository
        self._cred_repo = credential_repository
        self._audit_repo = audit_repository
        self._user_repo = user_repository
        self._settings = settings
        self._crypto = VaultCrypto(settings.vault_key_bytes)

    async def authorize_project(
        self, project_id: str, current_user: UserPublic
    ) -> dict[str, Any]:
        """Fetch project and verify ownership or admin permission."""
        doc = await self._project_repo.find_by_id(project_id)
        if doc is None:
            raise NotFoundError(
                message="Project was not found.",
                code="PROJECT_NOT_FOUND",
            )
        if (
            str(doc["created_by"]) != current_user.id
            and current_user.role != "admin"
        ):
            raise ForbiddenError(
                message="You are not authorized to access this project.",
                code="PROJECT_ACCESS_DENIED",
            )
        return doc

    async def _resolve_unique_slug(
        self, base_slug: str, *, exclude_id: ObjectId | None = None
    ) -> str:
        candidate = base_slug
        counter = 2
        while await self._project_repo.slug_exists(candidate, exclude_id=exclude_id):
            candidate = f"{base_slug}-{counter}"
            counter += 1
        return candidate

    def _serialize_urls(
        self, raw_urls: dict[str, Any], owner_id: str
    ) -> ApplicationUrlsPublic:
        encrypted_uri = raw_urls.get("encrypted_mongodb_uri")
        masked_uri: str | None = None
        if isinstance(encrypted_uri, str) and encrypted_uri:
            try:
                plain = self._crypto.decrypt(
                    encrypted_uri, build_vault_aad(owner_id, "mongodb_uri")
                )
                masked_uri = mask_mongodb_uri(plain)
            except ValueError:
                masked_uri = "••••••••"

        return ApplicationUrlsPublic(
            frontend_production_url=raw_urls.get("frontend_production_url"),
            frontend_development_url=raw_urls.get("frontend_development_url"),
            frontend_staging_url=raw_urls.get("frontend_staging_url"),
            frontend_repository_url=raw_urls.get("frontend_repository_url"),
            backend_production_url=raw_urls.get("backend_production_url"),
            backend_development_url=raw_urls.get("backend_development_url"),
            backend_staging_url=raw_urls.get("backend_staging_url"),
            backend_api_docs_url=raw_urls.get("backend_api_docs_url"),
            backend_repository_url=raw_urls.get("backend_repository_url"),
            database_provider=raw_urls.get("database_provider"),
            database_name=raw_urls.get("database_name"),
            database_host=raw_urls.get("database_host"),
            has_mongodb_uri=bool(encrypted_uri),
            mongodb_uri_masked=masked_uri,
            database_dashboard_url=raw_urls.get("database_dashboard_url"),
            github_repository_url=raw_urls.get("github_repository_url"),
            live_application_url=raw_urls.get("live_application_url"),
            domain_name=raw_urls.get("domain_name"),
            domain_registrar_url=raw_urls.get("domain_registrar_url"),
            cicd_dashboard_url=raw_urls.get("cicd_dashboard_url"),
        )

    def _serialize_project(
        self, doc: dict[str, Any], *, credential_count: int = 0
    ) -> ProjectPublic:
        owner_id = str(doc["created_by"])
        return ProjectPublic(
            id=str(doc["_id"]),
            name=doc["name"],
            slug=doc["slug"],
            description=doc.get("description", ""),
            image_url=doc.get("image_url"),
            category=doc.get("category", "Web Application"),
            status=doc["status"],
            start_date=doc.get("start_date"),
            end_date=doc.get("end_date"),
            tags=list(doc.get("tags", [])),
            technologies=TechnologyStack.model_validate(doc.get("technologies", {})),
            servers=[
                ServerConfig.model_validate(s) for s in doc.get("servers", [])
            ],
            application_urls=self._serialize_urls(
                doc.get("application_urls", {}), owner_id
            ),
            technical_notes=TechnicalNotes.model_validate(
                doc.get("technical_notes", {})
            ),
            credential_count=credential_count,
            created_by=owner_id,
            created_at=doc["created_at"],
            updated_at=doc["updated_at"],
            archived_at=doc.get("archived_at"),
        )

    def _build_urls_doc(
        self,
        urls_input: ApplicationUrlsInput,
        *,
        owner_id: str,
        existing_encrypted_uri: str | None = None,
    ) -> dict[str, Any]:
        dumped = urls_input.model_dump(
            exclude={"mongodb_uri", "clear_mongodb_uri"}
        )

        if urls_input.clear_mongodb_uri:
            encrypted_uri = None
        elif urls_input.mongodb_uri:
            encrypted_uri = self._crypto.encrypt(
                urls_input.mongodb_uri,
                build_vault_aad(owner_id, "mongodb_uri"),
            )
        else:
            encrypted_uri = existing_encrypted_uri

        dumped["encrypted_mongodb_uri"] = encrypted_uri
        return dumped

    async def create_project(
        self, payload: ProjectCreate, current_user: UserPublic
    ) -> ProjectPublic:
        if payload.slug:
            if await self._project_repo.slug_exists(payload.slug):
                raise ConflictError(
                    message="A project with this slug already exists.",
                    code="PROJECT_SLUG_EXISTS",
                )
            slug = payload.slug
        else:
            slug = await self._resolve_unique_slug(
                slugify_project_name(payload.name)
            )

        now = datetime.now(UTC)
        owner_oid = ObjectId(current_user.id)
        archived_at = now if payload.status == "Archived" else None

        doc: dict[str, Any] = {
            "name": payload.name,
            "slug": slug,
            "description": payload.description.strip(),
            "image_url": payload.image_url,
            "category": payload.category,
            "status": payload.status,
            "previous_status": None if payload.status == "Archived" else payload.status,
            "start_date": payload.start_date.isoformat() if payload.start_date else None,
            "end_date": payload.end_date.isoformat() if payload.end_date else None,
            "tags": payload.tags,
            "technologies": payload.technologies.model_dump(),
            "servers": [s.model_dump() for s in payload.servers],
            "application_urls": self._build_urls_doc(
                payload.application_urls, owner_id=current_user.id
            ),
            "technical_notes": payload.technical_notes.model_dump(),
            "created_by": owner_oid,
            "created_at": now,
            "updated_at": now,
            "archived_at": archived_at,
        }

        created = await self._project_repo.create_project(doc)
        await self._audit_repo.record(
            project_id=created["_id"],
            action="project.created",
            performed_by=owner_oid,
            performed_by_email=str(current_user.email),
            metadata={"name": created["name"], "slug": created["slug"]},
        )
        return self._serialize_project(created, credential_count=0)

    async def list_projects(
        self,
        *,
        current_user: UserPublic,
        search: str | None = None,
        status: ProjectStatus | None = None,
        frontend_tech: str | None = None,
        backend_tech: str | None = None,
        database_tech: str | None = None,
        sort: ProjectSort = "newest",
        page: int = 1,
        page_size: int = 12,
    ) -> ProjectListData:
        owner_oid = (
            None if current_user.role == "admin" else ObjectId(current_user.id)
        )
        raw = await self._project_repo.list_projects(
            owner_id=owner_oid,
            search=search,
            status=status,
            frontend_tech=frontend_tech,
            backend_tech=backend_tech,
            database_tech=database_tech,
            sort=sort,
            page=page,
            page_size=page_size,
        )

        project_oids = [doc["_id"] for doc in raw["items"]]
        cred_counts = await self._cred_repo.count_by_project_ids(project_oids)

        serialized = [
            self._serialize_project(
                doc, credential_count=cred_counts.get(str(doc["_id"]), 0)
            )
            for doc in raw["items"]
        ]

        return ProjectListData(
            items=serialized,
            total=raw["total"],
            page=raw["page"],
            page_size=raw["page_size"],
            total_pages=raw["total_pages"],
            stats=ProjectStats.model_validate(raw["stats"]),
            available_filters=ProjectFilterOptions.model_validate(
                raw["available_filters"]
            ),
        )

    async def get_project(
        self, project_id: str, current_user: UserPublic
    ) -> ProjectPublic:
        doc = await self.authorize_project(project_id, current_user)
        counts = await self._cred_repo.count_by_project_ids([doc["_id"]])
        return self._serialize_project(
            doc, credential_count=counts.get(str(doc["_id"]), 0)
        )

    async def update_project(
        self,
        project_id: str,
        payload: ProjectUpdate,
        current_user: UserPublic,
    ) -> ProjectPublic:
        existing = await self.authorize_project(project_id, current_user)
        project_oid = existing["_id"]
        owner_id = str(existing["created_by"])

        if payload.slug:
            if await self._project_repo.slug_exists(
                payload.slug, exclude_id=project_oid
            ):
                raise ConflictError(
                    message="A project with this slug already exists.",
                    code="PROJECT_SLUG_EXISTS",
                )
            next_slug = payload.slug
        else:
            next_slug = existing["slug"]

        old_image_url = existing.get("image_url")
        if payload.remove_image:
            next_image_url = None
        elif payload.image_url is not None:
            next_image_url = payload.image_url
        else:
            next_image_url = old_image_url

        now = datetime.now(UTC)
        if payload.status == "Archived":
            archived_at = existing.get("archived_at") or now
            previous_status = (
                existing.get("previous_status")
                if existing.get("status") == "Archived"
                else existing.get("status")
            )
        else:
            archived_at = None
            previous_status = payload.status

        existing_encrypted_uri = existing.get("application_urls", {}).get(
            "encrypted_mongodb_uri"
        )
        updated_fields: dict[str, Any] = {
            "name": payload.name,
            "slug": next_slug,
            "description": payload.description.strip(),
            "image_url": next_image_url,
            "category": payload.category,
            "status": payload.status,
            "previous_status": previous_status,
            "start_date": payload.start_date.isoformat() if payload.start_date else None,
            "end_date": payload.end_date.isoformat() if payload.end_date else None,
            "tags": payload.tags,
            "technologies": payload.technologies.model_dump(),
            "servers": [s.model_dump() for s in payload.servers],
            "application_urls": self._build_urls_doc(
                payload.application_urls,
                owner_id=owner_id,
                existing_encrypted_uri=existing_encrypted_uri,
            ),
            "technical_notes": payload.technical_notes.model_dump(),
            "updated_at": now,
            "archived_at": archived_at,
        }

        updated = await self._project_repo.update_project(project_oid, updated_fields)
        if updated is None:
            raise NotFoundError(message="Project was not found.", code="PROJECT_NOT_FOUND")

        if old_image_url and old_image_url != next_image_url:
            refs = await self._project_repo.count_by_image_url(old_image_url)
            if refs == 0:
                delete_project_image_file(old_image_url, self._settings.UPLOAD_DIR)

        await self._audit_repo.record(
            project_id=project_oid,
            action="project.updated",
            performed_by=ObjectId(current_user.id),
            performed_by_email=str(current_user.email),
            metadata={"name": updated["name"]},
        )
        counts = await self._cred_repo.count_by_project_ids([project_oid])
        return self._serialize_project(
            updated, credential_count=counts.get(str(project_oid), 0)
        )

    async def duplicate_project(
        self, project_id: str, current_user: UserPublic
    ) -> ProjectPublic:
        source = await self.authorize_project(project_id, current_user)
        source_owner_id = str(source["created_by"])
        target_owner_oid = ObjectId(current_user.id)

        copy_name = f"{source['name']} (Copy)"[:140]
        copy_slug = await self._resolve_unique_slug(f"{source['slug']}-copy")
        now = datetime.now(UTC)

        urls_copy = dict(source.get("application_urls", {}))
        source_enc_uri = urls_copy.get("encrypted_mongodb_uri")
        if isinstance(source_enc_uri, str) and source_enc_uri:
            try:
                plain_uri = self._crypto.decrypt(
                    source_enc_uri, build_vault_aad(source_owner_id, "mongodb_uri")
                )
                urls_copy["encrypted_mongodb_uri"] = self._crypto.encrypt(
                    plain_uri, build_vault_aad(current_user.id, "mongodb_uri")
                )
            except ValueError:
                urls_copy["encrypted_mongodb_uri"] = None

        cloned_doc: dict[str, Any] = {
            "name": copy_name,
            "slug": copy_slug,
            "description": source.get("description", ""),
            "image_url": source.get("image_url"),
            "category": source.get("category", "Web Application"),
            "status": "Planning",
            "previous_status": "Planning",
            "start_date": source.get("start_date"),
            "end_date": source.get("end_date"),
            "tags": list(source.get("tags", [])),
            "technologies": dict(source.get("technologies", {})),
            "servers": [dict(s) for s in source.get("servers", [])],
            "application_urls": urls_copy,
            "technical_notes": dict(source.get("technical_notes", {})),
            "created_by": target_owner_oid,
            "created_at": now,
            "updated_at": now,
            "archived_at": None,
        }

        created = await self._project_repo.create_project(cloned_doc)
        await self._audit_repo.record(
            project_id=created["_id"],
            action="project.duplicated",
            performed_by=target_owner_oid,
            performed_by_email=str(current_user.email),
            metadata={"source_project_id": str(source["_id"])},
        )
        return self._serialize_project(created, credential_count=0)

    async def set_archive_state(
        self,
        project_id: str,
        *,
        archived: bool | None,
        current_user: UserPublic,
    ) -> ProjectPublic:
        existing = await self.authorize_project(project_id, current_user)
        project_oid = existing["_id"]
        currently_archived = existing.get("status") == "Archived"
        target_archived = (not currently_archived) if archived is None else archived

        now = datetime.now(UTC)
        if target_archived:
            prev_status = (
                existing.get("previous_status")
                if currently_archived
                else existing.get("status")
            )
            update_fields: dict[str, Any] = {
                "status": "Archived",
                "previous_status": prev_status or "Active",
                "archived_at": existing.get("archived_at") or now,
                "updated_at": now,
            }
            action = "project.archived"
        else:
            restored = existing.get("previous_status") or "Active"
            if restored == "Archived":
                restored = "Active"
            update_fields = {
                "status": restored,
                "previous_status": restored,
                "archived_at": None,
                "updated_at": now,
            }
            action = "project.unarchived"

        updated = await self._project_repo.update_project(project_oid, update_fields)
        if updated is None:
            raise NotFoundError(message="Project was not found.", code="PROJECT_NOT_FOUND")

        await self._audit_repo.record(
            project_id=project_oid,
            action=action,
            performed_by=ObjectId(current_user.id),
            performed_by_email=str(current_user.email),
            metadata={"status": updated["status"]},
        )
        counts = await self._cred_repo.count_by_project_ids([project_oid])
        return self._serialize_project(
            updated, credential_count=counts.get(str(project_oid), 0)
        )

    async def delete_project(
        self, project_id: str, current_user: UserPublic
    ) -> None:
        existing = await self.authorize_project(project_id, current_user)
        project_oid = existing["_id"]
        image_url = existing.get("image_url")

        await self._cred_repo.delete_all_for_project(project_oid)
        await self._audit_repo.delete_all_for_project(project_oid)
        await self._project_repo.delete_project(project_oid)

        if image_url:
            refs = await self._project_repo.count_by_image_url(image_url)
            if refs == 0:
                delete_project_image_file(image_url, self._settings.UPLOAD_DIR)

    async def reveal_database_uri(
        self,
        *,
        project_id: str,
        current_password: str,
        current_user: UserPublic,
    ) -> DbUriRevealData:
        user_doc = await self._user_repo.find_by_id(current_user.id)
        if user_doc is None or not verify_password(
            current_password, user_doc["password_hash"]
        ):
            raise AuthenticationError(
                message="Password verification failed. Unable to reveal sensitive connection URI.",
                code="REAUTH_FAILED",
            )

        project = await self.authorize_project(project_id, current_user)
        owner_id = str(project["created_by"])
        encrypted_uri = project.get("application_urls", {}).get(
            "encrypted_mongodb_uri"
        )
        plain_uri: str | None = None
        if isinstance(encrypted_uri, str) and encrypted_uri:
            plain_uri = self._crypto.decrypt(
                encrypted_uri, build_vault_aad(owner_id, "mongodb_uri")
            )

        now = datetime.now(UTC)
        await self._audit_repo.record(
            project_id=project["_id"],
            action="project.db_uri_revealed",
            performed_by=ObjectId(current_user.id),
            performed_by_email=str(current_user.email),
            metadata={"field": "mongodb_uri"},
        )
        return DbUriRevealData(
            project_id=str(project["_id"]),
            mongodb_uri=plain_uri,
            revealed_at=now,
        )

    async def list_audit_logs(
        self, project_id: str, current_user: UserPublic
    ) -> list[ProjectAuditLogPublic]:
        project = await self.authorize_project(project_id, current_user)
        logs = await self._audit_repo.list_for_project(project["_id"], limit=30)
        return [
            ProjectAuditLogPublic(
                id=str(entry["_id"]),
                project_id=str(entry["project_id"]),
                credential_id=(
                    str(entry["credential_id"])
                    if entry.get("credential_id") is not None
                    else None
                ),
                action=entry["action"],
                performed_by=str(entry["performed_by"]),
                performed_by_email=entry["performed_by_email"],
                metadata=entry.get("metadata", {}),
                timestamp=entry["timestamp"],
            )
            for entry in logs
        ]

    async def can_access_media(
        self, image_url: str, current_user: UserPublic
    ) -> bool:
        if current_user.role == "admin":
            return True
        owner_oid = ObjectId(current_user.id)
        count = await self._project_repo._collection.count_documents(
            {"image_url": image_url, "created_by": owner_oid}
        )
        return count > 0
