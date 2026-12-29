"""Secure project thumbnail file storage and magic-byte validation."""

from pathlib import Path
import re
import uuid

from fastapi import UploadFile, status

from app.core.exceptions import AppException

ALLOWED_IMAGE_EXTENSIONS: dict[str, str] = {
    ".jpg": "jpg",
    ".jpeg": "jpg",
    ".png": "png",
    ".webp": "webp",
}

CANONICAL_MIME_TYPES: dict[str, str] = {
    "jpg": "image/jpeg",
    "png": "image/png",
    "webp": "image/webp",
}

_SAFE_MEDIA_FILENAME_RE = re.compile(r"^[a-f0-9]{32}\.(jpg|png|webp)$")
_MEDIA_URL_PREFIX = "/api/v1/projects/media/"


def detect_image_format(data: bytes) -> str | None:
    """Inspect magic bytes to identify genuine JPEG, PNG, or WEBP content."""
    if len(data) < 12:
        return None
    if data[:3] == b"\xff\xd8\xff":
        return "jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


async def save_project_image(
    *,
    upload_file: UploadFile,
    upload_dir: str | Path,
    max_bytes: int,
) -> str:
    """Validate and save an uploaded project image to local file storage."""
    raw_name = (upload_file.filename or "").strip()
    suffix = Path(raw_name).suffix.lower()
    if suffix not in ALLOWED_IMAGE_EXTENSIONS:
        raise AppException(
            message="Invalid image file extension. Supported formats: JPG, JPEG, PNG, WEBP.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_IMAGE_TYPE",
        )

    chunks: list[bytes] = []
    total_size = 0
    chunk_size = 64 * 1024

    while True:
        chunk = await upload_file.read(chunk_size)
        if not chunk:
            break
        total_size += len(chunk)
        if total_size > max_bytes:
            raise AppException(
                message=f"Image exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB.",
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                code="IMAGE_TOO_LARGE",
            )
        chunks.append(chunk)

    content = b"".join(chunks)
    if not content:
        raise AppException(
            message="Uploaded image file is empty.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="EMPTY_IMAGE_FILE",
        )

    detected_format = detect_image_format(content[:32])
    expected_format = ALLOWED_IMAGE_EXTENSIONS[suffix]
    if detected_format is None or detected_format != expected_format:
        raise AppException(
            message="File content does not match a valid JPG, PNG, or WEBP image.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_IMAGE_CONTENT",
        )

    projects_dir = Path(upload_dir).resolve() / "projects"
    projects_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid.uuid4().hex}.{detected_format}"
    destination = (projects_dir / filename).resolve()
    if not destination.is_relative_to(projects_dir):
        raise AppException(
            message="Invalid storage path.",
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_PATH",
        )

    destination.write_bytes(content)
    return f"{_MEDIA_URL_PREFIX}{filename}"


def resolve_media_path(filename: str, upload_dir: str | Path) -> tuple[Path, str] | None:
    """Resolve a validated media filename to its disk path and MIME type."""
    match = _SAFE_MEDIA_FILENAME_RE.match(filename)
    if not match:
        return None
    ext = match.group(1)
    projects_dir = (Path(upload_dir).resolve() / "projects").resolve()
    candidate = (projects_dir / filename).resolve()
    if not candidate.is_relative_to(projects_dir) or not candidate.is_file():
        return None
    return candidate, CANONICAL_MIME_TYPES[ext]


def delete_project_image_file(image_url: str | None, upload_dir: str | Path) -> None:
    """Delete a stored project image file if image_url points to local media storage."""
    if not image_url or not image_url.startswith(_MEDIA_URL_PREFIX):
        return
    filename = image_url[len(_MEDIA_URL_PREFIX) :]
    resolved = resolve_media_path(filename, upload_dir)
    if resolved is not None:
        file_path, _mime = resolved
        file_path.unlink(missing_ok=True)
