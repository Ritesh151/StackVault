"""Authentication and user validation schemas (Pydantic v2)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class LoginRequest(BaseModel):
    """Payload for POST /api/v1/auth/login."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email_field(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def validate_password_non_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Password cannot be empty or whitespace.")
        return value


class UserCreate(BaseModel):
    """Validation schema for creating a user or seeding initial admin."""

    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    role: Literal["admin", "user"] = "user"
    is_active: bool = True

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email_field(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Password cannot be whitespace.")
        if not any(ch.isalpha() for ch in value) or not any(ch.isdigit() for ch in value):
            raise ValueError(
                "Password must contain at least one letter and one number."
            )
        return value


class UserPublic(BaseModel):
    """Public user representation; strictly excludes password_hash."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    full_name: str
    email: EmailStr
    role: Literal["admin", "user"]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AuthUserData(BaseModel):
    """Authentication response payload wrapping the public user profile."""

    user: UserPublic
