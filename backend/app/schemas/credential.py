"""Pydantic v2 schemas for the encrypted Project Credential Vault."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.schemas.project import _clean_optional_str, validate_safe_http_url

CredentialCategory = Literal[
    "Application Login",
    "Admin Panel",
    "Database Login",
    "Server Login",
    "Hosting Account",
    "GitHub Account",
    "API Credentials",
    "Other",
]


class CredentialCreate(BaseModel):
    """Payload for POST /api/v1/projects/{project_id}/credentials."""

    title: str = Field(..., min_length=2, max_length=120)
    platform: str = Field(default="", max_length=120)
    login_url: str | None = Field(default=None, max_length=500)
    username: str | None = Field(default=None, max_length=150)
    email: EmailStr | None = None
    password: str | None = Field(default=None, max_length=512)
    secret: str | None = Field(default=None, max_length=2048)
    category: CredentialCategory = "Application Login"
    description: str = Field(default="", max_length=1000)

    @field_validator("title")
    @classmethod
    def clean_required_label(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("platform")
    @classmethod
    def clean_optional_platform(cls, value: str) -> str:
        return " ".join(value.strip().split())

    @field_validator("login_url")
    @classmethod
    def check_login_url(cls, value: str | None) -> str | None:
        return validate_safe_http_url(value)

    @field_validator("username")
    @classmethod
    def clean_username(cls, value: str | None) -> str | None:
        return _clean_optional_str(value)

    @field_validator("email", mode="before")
    @classmethod
    def clean_empty_email(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("password", "secret")
    @classmethod
    def clean_secret_if_empty(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return None
        return value


class CredentialUpdate(BaseModel):
    """Payload for PUT /api/v1/projects/{project_id}/credentials/{credential_id}."""

    title: str = Field(..., min_length=2, max_length=120)
    platform: str = Field(default="", max_length=120)
    login_url: str | None = Field(default=None, max_length=500)
    username: str | None = Field(default=None, max_length=150)
    email: EmailStr | None = None
    password: str | None = Field(default=None, max_length=512)
    secret: str | None = Field(default=None, max_length=2048)
    clear_password: bool = False
    clear_secret: bool = False
    category: CredentialCategory = "Application Login"
    description: str = Field(default="", max_length=1000)

    @field_validator("title")
    @classmethod
    def clean_required_label(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("platform")
    @classmethod
    def clean_optional_platform(cls, value: str) -> str:
        return " ".join(value.strip().split())

    @field_validator("login_url")
    @classmethod
    def check_login_url(cls, value: str | None) -> str | None:
        return validate_safe_http_url(value)

    @field_validator("username")
    @classmethod
    def clean_username(cls, value: str | None) -> str | None:
        return _clean_optional_str(value)

    @field_validator("email", mode="before")
    @classmethod
    def clean_empty_email(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("password", "secret")
    @classmethod
    def clean_secret_if_empty(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return None
        return value


class CredentialPublic(BaseModel):
    """Masked credential response (never exposes decrypted or encrypted secrets)."""

    id: str
    project_id: str
    title: str
    platform: str
    login_url: str | None = None
    username: str | None = None
    email: str | None = None
    category: CredentialCategory
    description: str
    has_password: bool
    password_masked: str | None = None
    has_secret: bool
    secret_masked: str | None = None
    created_at: datetime
    updated_at: datetime


class CredentialRevealRequest(BaseModel):
    """Re-authentication payload required before decrypting sensitive secrets."""

    current_password: str = Field(..., min_length=1, max_length=128)

    @field_validator("current_password")
    @classmethod
    def ensure_non_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Current account password is required.")
        return value


class CredentialRevealData(BaseModel):
    """Decrypted credential payload returned exclusively by POST .../reveal."""

    id: str
    project_id: str
    title: str
    password: str | None = None
    secret: str | None = None
    revealed_at: datetime
