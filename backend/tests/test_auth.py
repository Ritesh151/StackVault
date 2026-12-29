"""Authentication, session revocation, CORS, and admin seed tests."""

from datetime import UTC, datetime, timedelta

import pytest

from app.core.config import Settings, get_settings
from app.core.security import create_access_token
from app.services.admin_seed_service import seed_initial_admin


@pytest.mark.asyncio
async def test_seed_initial_admin_idempotent_and_reset(test_db):
    settings = get_settings()

    first = await seed_initial_admin(database=test_db, settings=settings)
    assert first == "created"

    second = await seed_initial_admin(database=test_db, settings=settings)
    assert second == "already_exists"

    users_count = await test_db["users"].count_documents({})
    assert users_count == 1

    updated = await seed_initial_admin(
        database=test_db, settings=settings, reset_password=True
    )
    assert updated == "updated"


@pytest.mark.asyncio
async def test_seed_initial_admin_requires_env_credentials(test_db):
    settings_missing = Settings(
        MONGODB_URI="mongodb://localhost:27017",
        MONGODB_DATABASE="modular_management_test_db",
        JWT_SECRET_KEY="x" * 48,
        FRONTEND_URL="http://localhost:3000",
        ADMIN_EMAIL=None,
        ADMIN_PASSWORD=None,
    )
    with pytest.raises(ValueError, match="ADMIN_EMAIL and ADMIN_PASSWORD"):
        await seed_initial_admin(database=test_db, settings=settings_missing)


@pytest.mark.asyncio
async def test_login_success_sets_httponly_cookie_and_persists_session(
    client, test_db, seeded_admin
):
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "  ADMIN@Example.Com ", "password": "AdminPass123!"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"]["user"]["email"] == "admin@example.com"
    assert body["data"]["user"]["role"] == "admin"
    assert "password_hash" not in body["data"]["user"]

    # Verify HttpOnly cookie flags
    set_cookie = response.headers.get("set-cookie", "")
    assert "access_token=" in set_cookie
    assert "HttpOnly" in set_cookie
    assert "SameSite=lax" in set_cookie.lower() or "samesite=lax" in set_cookie.lower()

    # Verify session was created in MongoDB
    session_count = await test_db["sessions"].count_documents({"is_revoked": False})
    assert session_count == 1


@pytest.mark.asyncio
async def test_login_invalid_password_rejected(client, seeded_admin):
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "WrongPassword123!"},
    )
    assert response.status_code == 401
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "INVALID_CREDENTIALS"
    assert "access_token" not in response.cookies


@pytest.mark.asyncio
async def test_login_unknown_email_rejected(client, seeded_admin):
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "AdminPass123!"},
    )
    assert response.status_code == 401
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "INVALID_CREDENTIALS"


@pytest.mark.asyncio
async def test_login_disabled_user_forbidden(client, inactive_user):
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "disabled@example.com", "password": "DisabledPass123!"},
    )
    assert response.status_code == 403
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "ACCOUNT_DISABLED"


@pytest.mark.asyncio
async def test_protected_me_requires_authentication(client):
    response = await client.get("/api/v1/auth/me")
    assert response.status_code == 401
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "AUTHENTICATION_REQUIRED"


@pytest.mark.asyncio
async def test_protected_me_rejects_tampered_and_expired_tokens(client, seeded_admin):
    # Tampered token
    client.cookies.set("access_token", "not.a.valid.jwt")
    response = await client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_TOKEN"

    # Expired token
    settings = get_settings()
    expired_token, _jti, _exp = create_access_token(
        subject=str(seeded_admin["_id"]),
        role="admin",
        settings=settings,
        expires_delta=timedelta(minutes=-5),
    )
    client.cookies.set("access_token", expired_token)
    response_expired = await client.get("/api/v1/auth/me")
    assert response_expired.status_code == 401
    assert response_expired.json()["error"]["code"] == "INVALID_TOKEN"


@pytest.mark.asyncio
async def test_logout_invalidates_session_and_rejects_reused_token(
    client, test_db, seeded_admin
):
    login_resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "AdminPass123!"},
    )
    assert login_resp.status_code == 200
    captured_token = client.cookies.get("access_token")
    assert captured_token

    # Authenticated request succeeds before logout
    me_before = await client.get("/api/v1/auth/me")
    assert me_before.status_code == 200
    assert me_before.json()["data"]["user"]["email"] == "admin@example.com"

    # Logout clears cookie and revokes session in MongoDB
    logout_resp = await client.post("/api/v1/auth/logout")
    assert logout_resp.status_code == 200
    assert logout_resp.json()["success"] is True

    revoked_count = await test_db["sessions"].count_documents({"is_revoked": True})
    assert revoked_count == 1

    # Replaying the exact same JWT cookie after logout must fail
    client.cookies.set("access_token", captured_token)
    me_after = await client.get("/api/v1/auth/me")
    assert me_after.status_code == 401
    assert me_after.json()["error"]["code"] == "SESSION_REVOKED"


@pytest.mark.asyncio
async def test_cors_allows_configured_frontend_with_credentials(client):
    preflight = await client.options(
        "/api/v1/auth/login",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )
    assert preflight.status_code == 200
    assert (
        preflight.headers.get("access-control-allow-origin")
        == "http://localhost:3000"
    )
    assert preflight.headers.get("access-control-allow-credentials") == "true"

    disallowed = await client.options(
        "/api/v1/auth/login",
        headers={
            "Origin": "https://evil.example.com",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert disallowed.headers.get("access-control-allow-origin") is None
