"""Database unavailability and runtime PyMongoError handling tests."""

from httpx import ASGITransport, AsyncClient
from pymongo.errors import ConnectionFailure
import pytest

from app.api.v1.dependencies import get_database
from app.core.config import get_settings
from app.database.client import db_manager
from app.main import create_application


@pytest.mark.asyncio
async def test_endpoints_return_503_when_database_not_connected():
    await db_manager.close()
    settings = get_settings()
    app = create_application(settings=settings)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        health_resp = await client.get("/api/v1/health")
        assert health_resp.status_code == 503
        health_body = health_resp.json()
        assert health_body["success"] is False
        assert health_body["error"]["code"] == "DATABASE_UNAVAILABLE"

        login_resp = await client.post(
            "/api/v1/auth/login",
            json={"email": "admin@example.com", "password": "AdminPass123!"},
        )
        assert login_resp.status_code == 503
        assert login_resp.json()["error"]["code"] == "DATABASE_UNAVAILABLE"

        client.cookies.set("access_token", "some.token.value")
        me_resp = await client.get("/api/v1/auth/me")
        assert me_resp.status_code == 503
        assert me_resp.json()["error"]["code"] == "DATABASE_UNAVAILABLE"


class _BrokenCollection:
    async def find_one(self, *_args, **_kwargs):
        raise ConnectionFailure("Simulated MongoDB outage")


class _BrokenDatabase:
    def __getitem__(self, _name: str):
        return _BrokenCollection()


@pytest.mark.asyncio
async def test_pymongo_error_handled_gracefully_with_503(app_instance, client):
    app_instance.dependency_overrides[get_database] = lambda: _BrokenDatabase()

    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "AdminPass123!"},
    )
    assert response.status_code == 503
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "DATABASE_UNAVAILABLE"
    assert "Simulated MongoDB outage" not in body["message"]
