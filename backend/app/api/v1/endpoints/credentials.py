"""Encrypted project credential vault endpoints."""

from fastapi import APIRouter, Depends, status

from app.api.v1.dependencies import get_credential_service, get_current_user
from app.core.rate_limit import rate_limiter
from app.core.responses import success_response
from app.schemas.auth import UserPublic
from app.schemas.common import ApiResponse
from app.schemas.credential import (
    CredentialCreate,
    CredentialPublic,
    CredentialRevealData,
    CredentialRevealRequest,
    CredentialUpdate,
)
from app.services.credential_service import CredentialService

router = APIRouter(
    prefix="/projects/{project_id}/credentials",
    tags=["Project Credentials Vault"],
)


@router.post(
    "",
    response_model=ApiResponse[CredentialPublic],
    status_code=status.HTTP_201_CREATED,
    summary="Create an encrypted credential record for a project",
)
async def create_credential(
    project_id: str,
    payload: CredentialCreate,
    current_user: UserPublic = Depends(get_current_user),
    credential_service: CredentialService = Depends(get_credential_service),
) -> dict:
    """Encrypt secrets with AES-256-GCM and store credential record."""
    cred = await credential_service.create_credential(
        project_id=project_id,
        payload=payload,
        current_user=current_user,
    )
    return success_response(
        message="Credential saved securely.",
        data=cred.model_dump(mode="json"),
    )


@router.get(
    "",
    response_model=ApiResponse[list[CredentialPublic]],
    status_code=status.HTTP_200_OK,
    summary="List masked credential records for a project",
)
async def list_credentials(
    project_id: str,
    current_user: UserPublic = Depends(get_current_user),
    credential_service: CredentialService = Depends(get_credential_service),
) -> dict:
    """Return masked project credentials without exposing plaintext secrets."""
    creds = await credential_service.list_credentials(
        project_id=project_id,
        current_user=current_user,
    )
    return success_response(
        message="Credentials retrieved successfully.",
        data=[c.model_dump(mode="json") for c in creds],
    )


@router.get(
    "/{credential_id}",
    response_model=ApiResponse[CredentialPublic],
    status_code=status.HTTP_200_OK,
    summary="Get a masked credential record",
)
async def get_credential(
    project_id: str,
    credential_id: str,
    current_user: UserPublic = Depends(get_current_user),
    credential_service: CredentialService = Depends(get_credential_service),
) -> dict:
    """Return a single masked credential record without plaintext secrets."""
    cred = await credential_service.get_credential(
        project_id=project_id,
        credential_id=credential_id,
        current_user=current_user,
    )
    return success_response(
        message="Credential retrieved successfully.",
        data=cred.model_dump(mode="json"),
    )


@router.put(
    "/{credential_id}",
    response_model=ApiResponse[CredentialPublic],
    status_code=status.HTTP_200_OK,
    summary="Update a credential record",
)
async def update_credential(
    project_id: str,
    credential_id: str,
    payload: CredentialUpdate,
    current_user: UserPublic = Depends(get_current_user),
    credential_service: CredentialService = Depends(get_credential_service),
) -> dict:
    """Update credential fields while preserving unedited encrypted secrets."""
    cred = await credential_service.update_credential(
        project_id=project_id,
        credential_id=credential_id,
        payload=payload,
        current_user=current_user,
    )
    return success_response(
        message="Credential updated successfully.",
        data=cred.model_dump(mode="json"),
    )


@router.delete(
    "/{credential_id}",
    response_model=ApiResponse[None],
    status_code=status.HTTP_200_OK,
    summary="Delete a credential record",
)
async def delete_credential(
    project_id: str,
    credential_id: str,
    current_user: UserPublic = Depends(get_current_user),
    credential_service: CredentialService = Depends(get_credential_service),
) -> dict:
    """Permanently delete a credential record and log an audit entry."""
    await credential_service.delete_credential(
        project_id=project_id,
        credential_id=credential_id,
        current_user=current_user,
    )
    return success_response(
        message="Credential deleted successfully.",
        data=None,
    )


@router.post(
    "/{credential_id}/reveal",
    response_model=ApiResponse[CredentialRevealData],
    status_code=status.HTTP_200_OK,
    summary="Reveal decrypted credential password/secret after password re-authentication",
)
async def reveal_credential(
    project_id: str,
    credential_id: str,
    payload: CredentialRevealRequest,
    current_user: UserPublic = Depends(get_current_user),
    credential_service: CredentialService = Depends(get_credential_service),
) -> dict:
    """Verify current user password, audit log reveal, and return decrypted secrets."""
    rate_limiter.check(
        key=f"reveal_secret:{current_user.id}",
        max_requests=10,
        window_seconds=60,
    )
    revealed = await credential_service.reveal_credential(
        project_id=project_id,
        credential_id=credential_id,
        current_password=payload.current_password,
        current_user=current_user,
    )
    return success_response(
        message="Credential revealed securely.",
        data=revealed.model_dump(mode="json"),
    )
