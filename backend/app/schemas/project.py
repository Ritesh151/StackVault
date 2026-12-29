"""Pydantic v2 schemas for projects, technologies, infrastructure, URLs, and notes."""

from datetime import date, datetime
import ipaddress
import re
from typing import Literal
from urllib.parse import urlsplit
import uuid

from pydantic import BaseModel, Field, field_validator, model_validator

ProjectStatus = Literal[
    "Planning",
    "In Development",
    "Active",
    "On Hold",
    "Completed",
    "Archived",
]

HostingProvider = Literal[
    "DigitalOcean",
    "AWS",
    "Azure",
    "Google Cloud",
    "Vercel",
    "Netlify",
    "Hostinger",
    "Custom",
]

ProjectSort = Literal["newest", "oldest", "alphabetical"]

_SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
_PRIVATE_KEY_MARKERS = (
    "-----BEGIN RSA PRIVATE KEY-----",
    "-----BEGIN OPENSSH PRIVATE KEY-----",
    "-----BEGIN EC PRIVATE KEY-----",
    "-----BEGIN PRIVATE KEY-----",
    "-----BEGIN DSA PRIVATE KEY-----",
    "-----BEGIN PGP PRIVATE KEY BLOCK-----",
)
_MEDIA_PREFIX = "/api/v1/projects/media/"


def _clean_optional_str(value: str | None) -> str | None:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


def _reject_private_key_material(value: str, field_label: str) -> str:
    upper = value.upper()
    if any(marker in upper for marker in _PRIVATE_KEY_MARKERS):
        raise ValueError(
            f"SSH or private key material cannot be stored in {field_label}."
        )
    return value


def validate_safe_http_url(value: str | None) -> str | None:
    cleaned = _clean_optional_str(value)
    if cleaned is None:
        return None
    if any(ch.isspace() for ch in cleaned):
        raise ValueError("URL must not contain whitespace.")
    parsed = urlsplit(cleaned)
    if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc:
        raise ValueError("URL must start with http:// or https:// and include a valid host.")
    return cleaned


def validate_image_url(value: str | None) -> str | None:
    cleaned = _clean_optional_str(value)
    if cleaned is None:
        return None
    if cleaned.startswith(_MEDIA_PREFIX):
        filename = cleaned[len(_MEDIA_PREFIX) :]
        if not re.fullmatch(r"[a-f0-9]{32}\.(jpg|png|webp)", filename):
            raise ValueError("Invalid stored image reference.")
        return cleaned
    return validate_safe_http_url(cleaned)


def validate_mongodb_uri(value: str | None) -> str | None:
    cleaned = _clean_optional_str(value)
    if cleaned is None:
        return None
    if any(ch.isspace() for ch in cleaned):
        raise ValueError("MongoDB URI must not contain whitespace.")
    parsed = urlsplit(cleaned)
    if parsed.scheme.lower() not in {"mongodb", "mongodb+srv"} or not parsed.netloc:
        raise ValueError("MongoDB URI must start with mongodb:// or mongodb+srv://.")
    return cleaned


def _dedupe_str_list(values: list[str], *, max_items: int = 30) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for item in values:
        cleaned = " ".join(item.strip().split())
        if not cleaned:
            continue
        key = cleaned.lower()
        if key not in seen:
            seen.add(key)
            result.append(cleaned[:80])
        if len(result) >= max_items:
            break
    return result


def slugify_project_name(name: str) -> str:
    """Convert a project name into a clean URL-safe slug."""
    slug = re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")
    return slug or "project"


class TechnologyStack(BaseModel):
    """Project technology stack categorized across layers."""

    frontend: list[str] = Field(default_factory=list)
    backend: list[str] = Field(default_factory=list)
    database: list[str] = Field(default_factory=list)
    additional: list[str] = Field(default_factory=list)

    @field_validator("frontend", "backend", "database", "additional")
    @classmethod
    def clean_tech_list(cls, value: list[str]) -> list[str]:
        return _dedupe_str_list(value, max_items=25)


class ServerConfig(BaseModel):
    """Server and hosting infrastructure configuration."""

    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    provider: HostingProvider = "DigitalOcean"
    custom_provider: str | None = Field(default=None, max_length=100)
    server_name: str = Field(..., min_length=1, max_length=120)
    ip_address: str | None = Field(default=None, max_length=64)
    hostname: str | None = Field(default=None, max_length=255)
    operating_system: str | None = Field(default=None, max_length=100)
    region: str | None = Field(default=None, max_length=100)
    ssh_port: int | None = Field(default=22, ge=1, le=65535)
    deployment_method: str | None = Field(default=None, max_length=120)
    dashboard_url: str | None = Field(default=None, max_length=500)
    notes: str = Field(default="", max_length=2000)

    @field_validator("id")
    @classmethod
    def ensure_id(cls, value: str) -> str:
        return value.strip() or uuid.uuid4().hex

    @field_validator("server_name")
    @classmethod
    def validate_server_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Server name cannot be empty.")
        return _reject_private_key_material(cleaned, "server_name")

    @field_validator("custom_provider", "hostname", "operating_system", "region", "deployment_method")
    @classmethod
    def clean_server_strings(cls, value: str | None) -> str | None:
        cleaned = _clean_optional_str(value)
        if cleaned is not None:
            _reject_private_key_material(cleaned, "server configuration")
        return cleaned

    @field_validator("ip_address")
    @classmethod
    def validate_ip(cls, value: str | None) -> str | None:
        cleaned = _clean_optional_str(value)
        if cleaned is None:
            return None
        try:
            ipaddress.ip_address(cleaned)
        except ValueError as exc:
            raise ValueError("Server IP address must be a valid IPv4 or IPv6 address.") from exc
        return cleaned

    @field_validator("dashboard_url")
    @classmethod
    def validate_dashboard_url(cls, value: str | None) -> str | None:
        return validate_safe_http_url(value)

    @field_validator("notes")
    @classmethod
    def validate_notes(cls, value: str) -> str:
        return _reject_private_key_material(value, "infrastructure notes")


class ApplicationUrlsInput(BaseModel):
    """Input schema for project environment, database, and repository URLs."""

    frontend_production_url: str | None = Field(default=None, max_length=500)
    frontend_development_url: str | None = Field(default=None, max_length=500)
    frontend_staging_url: str | None = Field(default=None, max_length=500)
    frontend_repository_url: str | None = Field(default=None, max_length=500)

    backend_production_url: str | None = Field(default=None, max_length=500)
    backend_development_url: str | None = Field(default=None, max_length=500)
    backend_staging_url: str | None = Field(default=None, max_length=500)
    backend_api_docs_url: str | None = Field(default=None, max_length=500)
    backend_repository_url: str | None = Field(default=None, max_length=500)

    database_provider: str | None = Field(default=None, max_length=120)
    database_name: str | None = Field(default=None, max_length=120)
    database_host: str | None = Field(default=None, max_length=255)
    mongodb_uri: str | None = Field(default=None, max_length=1000)
    clear_mongodb_uri: bool = False
    database_dashboard_url: str | None = Field(default=None, max_length=500)

    github_repository_url: str | None = Field(default=None, max_length=500)
    live_application_url: str | None = Field(default=None, max_length=500)
    domain_name: str | None = Field(default=None, max_length=255)
    domain_registrar_url: str | None = Field(default=None, max_length=500)
    cicd_dashboard_url: str | None = Field(default=None, max_length=500)

    @field_validator(
        "frontend_production_url",
        "frontend_development_url",
        "frontend_staging_url",
        "frontend_repository_url",
        "backend_production_url",
        "backend_development_url",
        "backend_staging_url",
        "backend_api_docs_url",
        "backend_repository_url",
        "database_dashboard_url",
        "github_repository_url",
        "live_application_url",
        "domain_registrar_url",
        "cicd_dashboard_url",
    )
    @classmethod
    def check_http_url(cls, value: str | None) -> str | None:
        return validate_safe_http_url(value)

    @field_validator("mongodb_uri")
    @classmethod
    def check_mongodb_uri(cls, value: str | None) -> str | None:
        return validate_mongodb_uri(value)

    @field_validator("database_provider", "database_name", "database_host", "domain_name")
    @classmethod
    def clean_plain_fields(cls, value: str | None) -> str | None:
        return _clean_optional_str(value)


class ApplicationUrlsPublic(BaseModel):
    """Public response representation of project URLs (never leaks raw DB URI)."""

    frontend_production_url: str | None = None
    frontend_development_url: str | None = None
    frontend_staging_url: str | None = None
    frontend_repository_url: str | None = None

    backend_production_url: str | None = None
    backend_development_url: str | None = None
    backend_staging_url: str | None = None
    backend_api_docs_url: str | None = None
    backend_repository_url: str | None = None

    database_provider: str | None = None
    database_name: str | None = None
    database_host: str | None = None
    has_mongodb_uri: bool = False
    mongodb_uri_masked: str | None = None
    database_dashboard_url: str | None = None

    github_repository_url: str | None = None
    live_application_url: str | None = None
    domain_name: str | None = None
    domain_registrar_url: str | None = None
    cicd_dashboard_url: str | None = None


class TechnicalNotes(BaseModel):
    """Structured multiline technical documentation per project."""

    installation_commands: str = Field(default="", max_length=10000)
    deployment_instructions: str = Field(default="", max_length=10000)
    environment_notes: str = Field(default="", max_length=10000)
    server_configuration_notes: str = Field(default="", max_length=10000)
    api_documentation_notes: str = Field(default="", max_length=10000)
    troubleshooting_notes: str = Field(default="", max_length=10000)
    additional_notes: str = Field(default="", max_length=10000)

    @field_validator(
        "installation_commands",
        "deployment_instructions",
        "environment_notes",
        "server_configuration_notes",
        "api_documentation_notes",
        "troubleshooting_notes",
        "additional_notes",
    )
    @classmethod
    def check_no_private_keys(cls, value: str) -> str:
        return _reject_private_key_material(value, "technical notes")


class ProjectBasePayload(BaseModel):
    """Shared validated fields for creating and updating a project."""

    name: str = Field(..., min_length=2, max_length=140)
    slug: str | None = Field(default=None, max_length=160)
    description: str = Field(default="", max_length=3000)
    image_url: str | None = Field(default=None, max_length=500)
    category: str = Field(default="Web Application", min_length=1, max_length=100)
    status: ProjectStatus = "Planning"
    start_date: date | None = None
    end_date: date | None = None
    tags: list[str] = Field(default_factory=list)
    technologies: TechnologyStack = Field(default_factory=TechnologyStack)
    servers: list[ServerConfig] = Field(default_factory=list, max_length=25)
    application_urls: ApplicationUrlsInput = Field(default_factory=ApplicationUrlsInput)
    technical_notes: TechnicalNotes = Field(default_factory=TechnicalNotes)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if len(cleaned) < 2:
            raise ValueError("Project name must be at least 2 characters.")
        return cleaned

    @field_validator("slug")
    @classmethod
    def clean_slug(cls, value: str | None) -> str | None:
        cleaned = _clean_optional_str(value)
        if cleaned is None:
            return None
        normalized = cleaned.lower()
        if not _SLUG_RE.match(normalized):
            raise ValueError(
                "Slug must contain only lowercase letters, numbers, and hyphens."
            )
        return normalized

    @field_validator("category")
    @classmethod
    def clean_category(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        return cleaned or "Web Application"

    @field_validator("image_url")
    @classmethod
    def check_image_url(cls, value: str | None) -> str | None:
        return validate_image_url(value)

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, value: list[str]) -> list[str]:
        return _dedupe_str_list(value, max_items=25)

    @model_validator(mode="after")
    def validate_dates(self) -> "ProjectBasePayload":
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("End date cannot be earlier than start date.")
        return self


class ProjectCreate(ProjectBasePayload):
    """Payload for POST /api/v1/projects."""


class ProjectUpdate(ProjectBasePayload):
    """Payload for PUT /api/v1/projects/{project_id}."""

    remove_image: bool = False


class ProjectArchiveRequest(BaseModel):
    """Optional payload for PATCH /api/v1/projects/{project_id}/archive."""

    archived: bool | None = None


class ProjectPublic(BaseModel):
    """Public project representation returned in list and detail endpoints."""

    id: str
    name: str
    slug: str
    description: str
    image_url: str | None = None
    category: str
    status: ProjectStatus
    start_date: str | None = None
    end_date: str | None = None
    tags: list[str]
    technologies: TechnologyStack
    servers: list[ServerConfig]
    application_urls: ApplicationUrlsPublic
    technical_notes: TechnicalNotes
    credential_count: int = 0
    created_by: str
    created_at: datetime
    updated_at: datetime
    archived_at: datetime | None = None


class ProjectStats(BaseModel):
    """Real project statistics computed from MongoDB."""

    total_projects: int
    active_projects: int
    archived_projects: int


class ProjectFilterOptions(BaseModel):
    """Distinct filter values available across stored projects."""

    frontend: list[str]
    backend: list[str]
    database: list[str]


class ProjectListData(BaseModel):
    """Paginated response payload for GET /api/v1/projects."""

    items: list[ProjectPublic]
    total: int
    page: int
    page_size: int
    total_pages: int
    stats: ProjectStats
    available_filters: ProjectFilterOptions


class ProjectImageUploadData(BaseModel):
    """Response payload for POST /api/v1/projects/upload-image."""

    image_url: str


class DbUriRevealData(BaseModel):
    """Response payload for POST /api/v1/projects/{project_id}/reveal-db-uri."""

    project_id: str
    mongodb_uri: str | None
    revealed_at: datetime


class ProjectAuditLogPublic(BaseModel):
    """Public audit trail entry for project and credential vault events."""

    id: str
    project_id: str
    credential_id: str | None = None
    action: str
    performed_by: str
    performed_by_email: str
    metadata: dict[str, str] = Field(default_factory=dict)
    timestamp: datetime
