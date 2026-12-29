"""Tests for /api/v1/health and /api/v1/dashboard/overview."""

import pytest


@pytest.mark.asyncio
async def test_health_endpoint_connected(client, test_db):
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"]["status"] == "healthy"
    assert body["data"]["database"] == "connected"


@pytest.mark.asyncio
async def test_dashboard_overview_requires_auth(client):
    response = await client.get("/api/v1/dashboard/overview")
    assert response.status_code == 401
    assert response.json()["success"] is False


@pytest.mark.asyncio
async def test_dashboard_overview_returns_real_admin_data(
    client, seeded_admin, seeded_user
):
    login_resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "AdminPass123!"},
    )
    assert login_resp.status_code == 200

    overview_resp = await client.get("/api/v1/dashboard/overview")
    assert overview_resp.status_code == 200
    body = overview_resp.json()
    assert body["success"] is True

    data = body["data"]
    assert data["user"]["email"] == "admin@example.com"
    assert "password_hash" not in data["user"]
    assert data["system_status"] == "operational"
    assert data["database_connected"] is True
    assert data["account"]["active_sessions"] == 1
    assert data["account"]["registered_users"] == 2
    assert data["recent_activity"] == []

    module_keys = {m["key"]: m["status"] for m in data["modules"]}
    assert module_keys == {
        "dashboard": "active",
        "project-management": "active",
        "settings": "coming_soon",
    }


@pytest.mark.asyncio
async def test_dashboard_overview_scopes_admin_count_for_standard_user(
    client, seeded_admin, seeded_user
):
    login_resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "member@example.com", "password": "MemberPass123!"},
    )
    assert login_resp.status_code == 200

    overview_resp = await client.get("/api/v1/dashboard/overview")
    assert overview_resp.status_code == 200
    data = overview_resp.json()["data"]
    assert data["account"]["role"] == "user"
    assert data["account"]["registered_users"] is None
