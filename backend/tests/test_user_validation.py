"""User validation, schema constraints, and MongoDB uniqueness tests."""

from datetime import UTC, datetime

from bson import ObjectId
from pydantic import ValidationError
import pytest

from app.core.exceptions import ConflictError
from app.core.security import hash_password
from app.models.user import new_user_document, serialize_user_doc
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserCreate


@pytest.mark.asyncio
async def test_login_validation_rejects_malformed_email_and_empty_password(client):
    bad_email_resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "not-an-email", "password": "ValidPass123!"},
    )
    assert bad_email_resp.status_code == 422
    body = bad_email_resp.json()
    assert body["success"] is False
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert any(d["field"] == "email" for d in body["error"]["details"])

    blank_pass_resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "   "},
    )
    assert blank_pass_resp.status_code == 422
    assert blank_pass_resp.json()["error"]["code"] == "VALIDATION_ERROR"

    missing_fields_resp = await client.post("/api/v1/auth/login", json={})
    assert missing_fields_resp.status_code == 422


def test_user_create_validation_enforces_name_email_and_password_rules():
    with pytest.raises(ValidationError):
        UserCreate(
            full_name="A",
            email="user@example.com",
            password="StrongPassword1",
        )

    with pytest.raises(ValidationError):
        UserCreate(
            full_name="Valid Name",
            email="invalid-email",
            password="StrongPassword1",
        )

    with pytest.raises(ValidationError):
        UserCreate(
            full_name="Valid Name",
            email="user@example.com",
            password="onlyletters",
        )

    valid = UserCreate(
        full_name="  Jane   Doe ",
        email="JANE.DOE@Example.COM",
        password="ValidPassword1",
    )
    assert valid.full_name == "Jane Doe"
    assert str(valid.email) == "jane.doe@example.com"


@pytest.mark.asyncio
async def test_unique_email_index_blocks_duplicate_users(test_db):
    repo = UserRepository(test_db)
    doc_one = new_user_document(
        full_name="First User",
        email="duplicate@example.com",
        password_hash=hash_password("Password123!"),
    )
    await repo.create_user(doc_one)

    doc_two = new_user_document(
        full_name="Second User",
        email="DUPLICATE@example.com",
        password_hash=hash_password("Password456!"),
    )
    with pytest.raises(ConflictError) as exc_info:
        await repo.create_user(doc_two)
    assert exc_info.value.code == "EMAIL_ALREADY_EXISTS"


def test_serialize_user_doc_never_exposes_password_hash():
    now = datetime.now(UTC)
    raw = {
        "_id": ObjectId(),
        "full_name": "Jane Doe",
        "email": "jane@example.com",
        "password_hash": "$argon2id$sensitivehash",
        "role": "admin",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    serialized = serialize_user_doc(raw)
    assert "password_hash" not in serialized
    assert serialized["id"] == str(raw["_id"])
    assert serialized["email"] == "jane@example.com"
