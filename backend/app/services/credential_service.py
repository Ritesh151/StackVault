"""Encrypted Project Credential Vault business logic service."""

from datetime import UTC, datetime
from typing import Any

from bson import ObjectId

from app.core.config import Settings
from app.core.exceptions import AuthenticationError, NotFoundError
from app.core.security import verify_password
from app.core.vault_crypto import VaultCrypto, build_vault_aad
from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.credential_repository import CredentialRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserPublic
from app.schemas.credential import (
    CredentialCreate,
    CredentialPublic,
    CredentialRevealData,
    CredentialUpdate,
)
from app.services.project_service import ProjectService

_MASKED_VALUE = "••••••••••••"


class CredentialService:
    """Manages encrypted credentials with fresh password re-authentication and audit trails."""

    def __init__(
        self,
        *,
        credential_repository: CredentialRepository,
        audit_repository: AuditLogRepository,
        user_repository: UserRepository,
        project_service: ProjectService,
        settings: Settings,
    ) -> None:
        self._cred_repo = credential_repository
        self._audit_repo = audit_repository
        self._user_repo = user_repository
        self._project_service = project_service
        self._crypto = VaultCrypto(settings.vault_key_bytes)

    @staticmethod
    def _serialize(doc: dict[str, Any]) -> CredentialPublic:
        has_pw = bool(doc.get("encrypted_password"))
        has_sec = bool(doc.get("encrypted_secret"))
        return CredentialPublic(
            id=str(doc["_id"]),
            project_id=str(doc["project_id"]),
            title=doc["title"],
            platform=doc["platform"],
            login_url=doc.get("login_url"),
            username=doc.get("username"),
            email=doc.get("email"),
            category=doc["category"],
            description=doc.get("description", ""),
            has_password=has_pw,
            password_masked=_MASKED_VALUE if has_pw else None,
            has_secret=has_sec,
            secret_masked=_MASKED_VALUE if has_sec else None,
            created_at=doc["created_at"],
            updated_at=doc["updated_at"],
        )

    async def create_credential(
        self,
        *,
        project_id: str,
        payload: CredentialCreate,
        current_user: UserPublic,
    ) -> CredentialPublic:
        project = await self._project_service.authorize_project(
            project_id, current_user
        )
        owner_id = str(project["created_by"])
        now = datetime.now(UTC)

        encrypted_password = (
            self._crypto.encrypt(
                payload.password,
                build_vault_aad(owner_id, "credential_password"),
            )
            if payload.password
            else None
        )
        encrypted_secret = (
            self._crypto.encrypt(
                payload.secret,
                build_vault_aad(owner_id, "credential_secret"),
            )
            if payload.secret
            else None
        )

        doc: dict[str, Any] = {
            "project_id": project["_id"],
            "title": payload.title,
            "platform": payload.platform,
            "login_url": payload.login_url,
            "username": payload.username,
            "email": str(payload.email).lower() if payload.email else None,
            "encrypted_password": encrypted_password,
            "encrypted_secret": encrypted_secret,
            "category": payload.category,
            "description": payload.description.strip(),
            "created_by": ObjectId(current_user.id),
            "created_at": now,
            "updated_at": now,
        }

        created = await self._cred_repo.create_credential(doc)
        await self._audit_repo.record(
            project_id=project["_id"],
            credential_id=created["_id"],
            action="credential.created",
            performed_by=ObjectId(current_user.id),
            performed_by_email=str(current_user.email),
            metadata={"title": created["title"], "category": created["category"]},
        )
        return self._serialize(created)

    async def list_credentials(
        self, *, project_id: str, current_user: UserPublic
    ) -> list[CredentialPublic]:
        project = await self._project_service.authorize_project(
            project_id, current_user
        )
        docs = await self._cred_repo.list_for_project(project["_id"])
        return [self._serialize(doc) for doc in docs]

    async def get_credential(
        self,
        *,
        project_id: str,
        credential_id: str,
        current_user: UserPublic,
    ) -> CredentialPublic:
        project = await self._project_service.authorize_project(
            project_id, current_user
        )
        doc = await self._cred_repo.find_by_id_and_project(
            credential_id, project["_id"]
        )
        if doc is None:
            raise NotFoundError(
                message="Credential record was not found.",
                code="CREDENTIAL_NOT_FOUND",
            )
        return self._serialize(doc)

    async def update_credential(
        self,
        *,
        project_id: str,
        credential_id: str,
        payload: CredentialUpdate,
        current_user: UserPublic,
    ) -> CredentialPublic:
        project = await self._project_service.authorize_project(
            project_id, current_user
        )
        existing = await self._cred_repo.find_by_id_and_project(
            credential_id, project["_id"]
        )
        if existing is None:
            raise NotFoundError(
                message="Credential record was not found.",
                code="CREDENTIAL_NOT_FOUND",
            )

        owner_id = str(project["created_by"])

        if payload.clear_password:
            next_enc_password = None
        elif payload.password:
            next_enc_password = self._crypto.encrypt(
                payload.password,
                build_vault_aad(owner_id, "credential_password"),
            )
        else:
            next_enc_password = existing.get("encrypted_password")

        if payload.clear_secret:
            next_enc_secret = None
        elif payload.secret:
            next_enc_secret = self._crypto.encrypt(
                payload.secret,
                build_vault_aad(owner_id, "credential_secret"),
            )
        else:
            next_enc_secret = existing.get("encrypted_secret")

        now = datetime.now(UTC)
        update_fields: dict[str, Any] = {
            "title": payload.title,
            "platform": payload.platform,
            "login_url": payload.login_url,
            "username": payload.username,
            "email": str(payload.email).lower() if payload.email else None,
            "encrypted_password": next_enc_password,
            "encrypted_secret": next_enc_secret,
            "category": payload.category,
            "description": payload.description.strip(),
            "updated_at": now,
        }

        updated = await self._cred_repo.update_credential(
            existing["_id"], project["_id"], update_fields
        )
        if updated is None:
            raise NotFoundError(
                message="Credential record was not found.",
                code="CREDENTIAL_NOT_FOUND",
            )

        await self._audit_repo.record(
            project_id=project["_id"],
            credential_id=existing["_id"],
            action="credential.updated",
            performed_by=ObjectId(current_user.id),
            performed_by_email=str(current_user.email),
            metadata={"title": updated["title"], "category": updated["category"]},
        )
        return self._serialize(updated)

    async def delete_credential(
        self,
        *,
        project_id: str,
        credential_id: str,
        current_user: UserPublic,
    ) -> None:
        project = await self._project_service.authorize_project(
            project_id, current_user
        )
        existing = await self._cred_repo.find_by_id_and_project(
            credential_id, project["_id"]
        )
        if existing is None:
            raise NotFoundError(
                message="Credential record was not found.",
                code="CREDENTIAL_NOT_FOUND",
            )

        await self._cred_repo.delete_credential(existing["_id"], project["_id"])
        await self._audit_repo.record(
            project_id=project["_id"],
            credential_id=existing["_id"],
            action="credential.deleted",
            performed_by=ObjectId(current_user.id),
            performed_by_email=str(current_user.email),
            metadata={"title": existing["title"], "category": existing["category"]},
        )

    async def reveal_credential(
        self,
        *,
        project_id: str,
        credential_id: str,
        current_password: str,
        current_user: UserPublic,
    ) -> CredentialRevealData:
        user_doc = await self._user_repo.find_by_id(current_user.id)
        if user_doc is None or not verify_password(
            current_password, user_doc["password_hash"]
        ):
            raise AuthenticationError(
                message="Password verification failed. Unable to reveal sensitive credential.",
                code="REAUTH_FAILED",
            )

        project = await self._project_service.authorize_project(
            project_id, current_user
        )
        cred = await self._cred_repo.find_by_id_and_project(
            credential_id, project["_id"]
        )
        if cred is None:
            raise NotFoundError(
                message="Credential record was not found.",
                code="CREDENTIAL_NOT_FOUND",
            )

        owner_id = str(project["created_by"])
        plain_password: str | None = None
        if cred.get("encrypted_password"):
            plain_password = self._crypto.decrypt(
                cred["encrypted_password"],
                build_vault_aad(owner_id, "credential_password"),
            )

        plain_secret: str | None = None
        if cred.get("encrypted_secret"):
            plain_secret = self._crypto.decrypt(
                cred["encrypted_secret"],
                build_vault_aad(owner_id, "credential_secret"),
            )

        now = datetime.now(UTC)
        await self._audit_repo.record(
            project_id=project["_id"],
            credential_id=cred["_id"],
            action="credential.revealed",
            performed_by=ObjectId(current_user.id),
            performed_by_email=str(current_user.email),
            metadata={"title": cred["title"], "category": cred["category"]},
        )

        return CredentialRevealData(
            id=str(cred["_id"]),
            project_id=str(project["_id"]),
            title=cred["title"],
            password=plain_password,
            secret=plain_secret,
            revealed_at=now,
        )
