"""Application configuration loaded from environment variables."""

import base64
from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings validated with Pydantic v2."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "Modular Management System API"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: Literal["development", "test", "staging", "production"] = "development"

    # MongoDB
    MONGODB_URI: str = Field(..., min_length=1)
    MONGODB_DATABASE: str = Field(..., min_length=1)
    MONGODB_SERVER_SELECTION_TIMEOUT_MS: int = Field(default=5000, ge=500, le=30000)

    # JWT
    JWT_SECRET_KEY: str = Field(..., min_length=32)
    JWT_ALGORITHM: Literal["HS256", "HS384", "HS512"] = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60, ge=5, le=1440)

    # Vault AES-256-GCM Encryption (32-byte key encoded as base64url or 64-char hex)
    VAULT_ENCRYPTION_KEY: str = Field(..., min_length=32)

    # File Storage
    UPLOAD_DIR: str = "uploads"
    MAX_IMAGE_SIZE_BYTES: int = Field(default=5 * 1024 * 1024, ge=1024, le=20 * 1024 * 1024)

    # Cookies
    COOKIE_NAME: str = "access_token"
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    COOKIE_DOMAIN: str | None = None

    # CORS
    FRONTEND_URL: str = Field(..., min_length=1)

    # Initial Admin Seed (validated strictly when running seed script)
    ADMIN_FULL_NAME: str = "System Administrator"
    ADMIN_EMAIL: str | None = None
    ADMIN_PASSWORD: str | None = None

    @field_validator("JWT_SECRET_KEY")
    @classmethod
    def validate_jwt_secret(cls, value: str) -> str:
        stripped = value.strip()
        insecure_placeholders = {
            "secret",
            "changeme",
            "replace-with-a-cryptographically-secure-random-secret-key",
        }
        if stripped.lower() in insecure_placeholders:
            raise ValueError(
                "JWT_SECRET_KEY cannot use a placeholder or weak value."
            )
        return stripped

    @field_validator("VAULT_ENCRYPTION_KEY")
    @classmethod
    def validate_vault_encryption_key(cls, value: str) -> str:
        stripped = value.strip()
        placeholders = {
            "replace-with-32-byte-base64-vault-encryption-key",
            "changeme",
        }
        if stripped.lower() in placeholders:
            raise ValueError(
                "VAULT_ENCRYPTION_KEY cannot use a placeholder value."
            )
        decode_vault_key_bytes(stripped)
        return stripped

    @property
    def vault_key_bytes(self) -> bytes:
        """Return 32-byte AES-256 key."""
        return decode_vault_key_bytes(self.VAULT_ENCRYPTION_KEY)

    @property
    def cors_origins(self) -> list[str]:
        """Parse comma-separated FRONTEND_URL values into clean origin list."""
        return [
            origin.strip().rstrip("/")
            for origin in self.FRONTEND_URL.split(",")
            if origin.strip()
        ]

    @property
    def cookie_secure_effective(self) -> bool:
        """Enforce Secure cookies in production or when explicitly configured."""
        return self.ENVIRONMENT == "production" or self.COOKIE_SECURE


def decode_vault_key_bytes(raw_key: str) -> bytes:
    """Decode a 32-byte AES-256 key from URL-safe base64 or hex."""
    stripped = raw_key.strip()
    if len(stripped) == 64:
        try:
            decoded_hex = bytes.fromhex(stripped)
            if len(decoded_hex) == 32:
                return decoded_hex
        except ValueError:
            pass

    try:
        padded = stripped + "=" * (-len(stripped) % 4)
        decoded_b64 = base64.urlsafe_b64decode(padded.encode("ascii"))
        if len(decoded_b64) == 32:
            return decoded_b64
    except Exception:
        pass

    raise ValueError(
        "VAULT_ENCRYPTION_KEY must decode to exactly 32 bytes (URL-safe base64 or 64-char hex)."
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
