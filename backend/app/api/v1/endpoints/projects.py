"""Project management, media upload, archive, duplication, and DB URI reveal APIs."""

from fastapi import APIRouter, Body, Depends, File, Query, UploadFile, status
from fastapi.responses import FileResponse
from pymongo.asynchronous.database import AsyncDatabase

from app.api.v1.dependencies import (
    get_current_user,
    get_database,
    get_project_service,
)
from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.rate_limit import rate_limiter
from app.core.responses import success_response
from app.core.storage import resolve_media_path, save_project_image
from app.schemas.auth import UserPublic
from app.schemas.common import ApiResponse
from app.schemas.credential import CredentialRevealRequest
from app.schemas.project import (
    DbUriRevealData,
    ProjectArchiveRequest,
    ProjectAuditLogPublic,
    ProjectCreate,
    ProjectImageUploadData,
    ProjectListData,
    ProjectPublic,
    ProjectSort,
    ProjectStatus,
    ProjectUpdate,
)
from app.services.project_service import ProjectService

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.post(
    "/upload-image",
    response_model=ApiResponse[ProjectImageUploadData],
    status_code=status.HTTP_201_CREATED,
    summary="Upload and validate a project thumbnail image",
)
async def upload_project_image(
    file: UploadFile = File(...),
    current_user: UserPublic = Depends(get_current_user),
    database: AsyncDatabase = Depends(get_database),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Validate extension, magic bytes, and size, then store image on disk."""
    rate_limiter.check(
        key=f"upload_image:{current_user.id}",
        max_requests=20,
        window_seconds=60,
    )
    image_url = await save_project_image(
        upload_file=file,
        upload_dir=settings.UPLOAD_DIR,
        max_bytes=settings.MAX_IMAGE_SIZE_BYTES,
    )
    await database["project_media"].insert_one(
        {
            "image_url": image_url,
            "uploaded_by": current_user.id,
        }
    )
    return success_response(
        message="Project image uploaded successfully.",
        data=ProjectImageUploadData(image_url=image_url).model_dump(mode="json"),
    )


@router.get(
    "/media/{filename}",
    summary="Retrieve an authenticated project thumbnail image",
)
async def get_project_media(
    filename: str,
    current_user: UserPublic = Depends(get_current_user),
    database: AsyncDatabase = Depends(get_database),
    project_service: ProjectService = Depends(get_project_service),
    settings: Settings = Depends(get_settings),
) -> FileResponse:
    """Serve stored project image after verifying authentication and access."""
    resolved = resolve_media_path(filename, settings.UPLOAD_DIR)
    if resolved is None:
        raise NotFoundError(
            message="Project image was not found.",
            code="IMAGE_NOT_FOUND",
        )
    file_path, media_type = resolved
    image_url = f"/api/v1/projects/media/{filename}"

    allowed = await project_service.can_access_media(image_url, current_user)
    if not allowed:
        media_doc = await database["project_media"].find_one(
            {"image_url": image_url, "uploaded_by": current_user.id}
        )
        if media_doc is None:
            raise ForbiddenError(
                message="You are not authorized to view this image.",
                code="MEDIA_ACCESS_DENIED",
            )

    return FileResponse(
        path=file_path,
        media_type=media_type,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": f'inline; filename="{filename}"',
            "Cache-Control": "private, max-age=300",
        },
    )


@router.post(
    "",
    response_model=ApiResponse[ProjectPublic],
    status_code=status.HTTP_201_CREATED,
    summary="Create a new project",
)
async def create_project(
    payload: ProjectCreate,
    current_user: UserPublic = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
) -> dict:
    """Create a project with stack, servers, URLs, encrypted DB URI, and notes."""
    project = await project_service.create_project(payload, current_user)
    return success_response(
        message="Project created successfully.",
        data=project.model_dump(mode="json"),
    )


@router.get(
    "",
    response_model=ApiResponse[ProjectListData],
    status_code=status.HTTP_200_OK,
    summary="List projects with search, filtering, sorting, and pagination",
)
async def list_projects(
    search: str | None = Query(default=None, max_length=120),
    status_filter: ProjectStatus | None = Query(default=None, alias="status"),
    frontend_tech: str | None = Query(default=None, max_length=80),
    backend_tech: str | None = Query(default=None, max_length=80),
    database_tech: str | None = Query(default=None, max_length=80),
    sort: ProjectSort = Query(default="newest"),
    page: int = Query(default=1, ge=1, le=10000),
    page_size: int = Query(default=12, ge=1, le=50),
    current_user: UserPublic = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
) -> dict:
    """Return paginated, filtered, sorted projects and aggregate counts."""
    listing = await project_service.list_projects(
        current_user=current_user,
        search=search,
        status=status_filter,
        frontend_tech=frontend_tech,
        backend_tech=backend_tech,
        database_tech=database_tech,
        sort=sort,
        page=page,
        page_size=page_size,
    )
    return success_response(
        message="Projects retrieved successfully.",
        data=listing.model_dump(mode="json"),
    )


@router.get(
    "/{project_id}",
    response_model=ApiResponse[ProjectPublic],
    status_code=status.HTTP_200_OK,
    summary="Get full project details",
)
async def get_project(
    project_id: str,
    current_user: UserPublic = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
) -> dict:
    """Retrieve a single project (with database connection URIs masked)."""
    project = await project_service.get_project(project_id, current_user)
    return success_response(
        message="Project retrieved successfully.",
        data=project.model_dump(mode="json"),
    )


@router.put(
    "/{project_id}",
    response_model=ApiResponse[ProjectPublic],
    status_code=status.HTTP_200_OK,
    summary="Update an existing project",
)
async def update_project(
    project_id: str,
    payload: ProjectUpdate,
    current_user: UserPublic = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
) -> dict:
    """Update project metadata, stack, servers, URLs, and notes."""
    project = await project_service.update_project(project_id, payload, current_user)
    return success_response(
        message="Project updated successfully.",
        data=project.model_dump(mode="json"),
    )


@router.delete(
    "/{project_id}",
    response_model=ApiResponse[None],
    status_code=status.HTTP_200_OK,
    summary="Delete a project and its vault credentials",
)
async def delete_project(
    project_id: str,
    current_user: UserPublic = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
) -> dict:
    """Permanently delete a project, its encrypted credentials, and audit logs."""
    await project_service.delete_project(project_id, current_user)
    return success_response(
        message="Project deleted successfully.",
        data=None,
    )


@router.post(
    "/{project_id}/duplicate",
    response_model=ApiResponse[ProjectPublic],
    status_code=status.HTTP_201_CREATED,
    summary="Duplicate an existing project",
)
async def duplicate_project(
    project_id: str,
    current_user: UserPublic = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
) -> dict:
    """Create a clean copy of a project with a unique slug."""
    duplicated = await project_service.duplicate_project(project_id, current_user)
    return success_response(
        message="Project duplicated successfully.",
        data=duplicated.model_dump(mode="json"),
    )


@router.patch(
    "/{project_id}/archive",
    response_model=ApiResponse[ProjectPublic],
    status_code=status.HTTP_200_OK,
    summary="Archive or unarchive a project",
)
async def archive_project(
    project_id: str,
    payload: ProjectArchiveRequest | None = Body(default=None),
    current_user: UserPublic = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
) -> dict:
    """Toggle or explicitly set archive status for a project."""
    archived_flag = payload.archived if payload is not None else None
    project = await project_service.set_archive_state(
        project_id, archived=archived_flag, current_user=current_user
    )
    action_label = "archived" if project.status == "Archived" else "restored"
    return success_response(
        message=f"Project {action_label} successfully.",
        data=project.model_dump(mode="json"),
    )


@router.post(
    "/{project_id}/reveal-db-uri",
    response_model=ApiResponse[DbUriRevealData],
    status_code=status.HTTP_200_OK,
    summary="Reveal encrypted MongoDB connection URI after password re-authentication",
)
async def reveal_database_uri(
    project_id: str,
    payload: CredentialRevealRequest,
    current_user: UserPublic = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
) -> dict:
    """Verify current user password and return decrypted MongoDB connection URI."""
    rate_limiter.check(
        key=f"reveal_secret:{current_user.id}",
        max_requests=10,
        window_seconds=60,
    )
    revealed = await project_service.reveal_database_uri(
        project_id=project_id,
        current_password=payload.current_password,
        current_user=current_user,
    )
    return success_response(
        message="Database connection URI revealed.",
        data=revealed.model_dump(mode="json"),
    )


@router.get(
    "/{project_id}/audit-logs",
    response_model=ApiResponse[list[ProjectAuditLogPublic]],
    status_code=status.HTTP_200_OK,
    summary="Retrieve recent audit log events for a project",
)
async def get_project_audit_logs(
    project_id: str,
    current_user: UserPublic = Depends(get_current_user),
    project_service: ProjectService = Depends(get_project_service),
) -> dict:
    """Return recent non-secret audit logs for project & credential vault actions."""
    logs = await project_service.list_audit_logs(project_id, current_user)
    return success_response(
        message="Audit logs retrieved successfully.",
        data=[log.model_dump(mode="json") for log in logs],
    )
