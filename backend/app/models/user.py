"""MongoDB user document helpers and serialization."""

from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any, Literal

UserRole = Literal["admin", "user"]


def normalize_email(email: str) -> str:
    """Normalize email addresses consistently for lookup and storage."""
    return email.strip().lower()


def new_user_document(
    *,
    full_name: str,
    email: str,
    password_hash: str,
    role: UserRole = "user",
    is_active: bool = True,
) -> dict[str, Any]:
    """Construct a new MongoDB user document with UTC timestamps."""
    now = datetime.now(UTC)
    return {
        "full_name": full_name.strip(),
        "email": normalize_email(email),
        "password_hash": password_hash,
        "role": role,
        "is_active": is_active,
        "created_at": now,
        "updated_at": now,
    }


def serialize_user_doc(doc: Mapping[str, Any]) -> dict[str, Any]:
    """Serialize a MongoDB user document into a safe public dictionary without password_hash."""
    return {
        "id": str(doc["_id"]),
        "full_name": doc["full_name"],
        "email": doc["email"],
        "role": doc["role"],
        "is_active": bool(doc.get("is_active", True)),
        "created_at": doc["created_at"],
        "updated_at": doc["updated_at"],
    }
