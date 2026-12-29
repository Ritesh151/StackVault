"""Pytest fixtures and test configuration with real MongoDB integration."""

import os
from collections.abc import AsyncIterator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

# Configure isolated test environment BEFORE importing application modules.
os.environ["ENVIRONMENT"] = "test"
os.environ["MONGODB_URI"] = os.environ.get("TEST_MONGODB_URI", "mongodb://localhost:27017")
os.environ["MONGODB_DATABASE"] = "modular_management_test_db"
os.environ["MONGODB_SERVER_SELECTION_TIMEOUT_MS"] = "3000"
os.environ["JWT_SECRET_KEY"] = "test-only-super-secure-jwt-signing-key-at-least-64-bytes-long-001"
os.environ["JWT_ALGORITHM"] = "HS256"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "30"
os.environ["VAULT_ENCRYPTION_KEY"] = "MDAwMTExMjIyMzMzNDQ0NTU1NjY2Nzc3ODg4OTk5MDA="
os.environ["UPLOAD_DIR"] = "/tmp/modular_management_test_uploads"
os.environ["FRONTEND_URL"] = "http://localhost:3000"
os.environ["COOKIE_NAME"] = "access_token"
os.environ["COOKIE_SECURE"] = "false"
os.environ["COOKIE_SAMESITE"] = "lax"
os.environ["ADMIN_FULL_NAME"] = "Test Admin"
os.environ["ADMIN_EMAIL"] = "admin@example.com"
os.environ["ADMIN_PASSWORD"] = "AdminPass123!"

from app.core.config import get_settings  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.database.client import db_manager  # noqa: E402
from app.database.indexes import ensure_indexes  # noqa: E402
from app.main import create_application  # noqa: E402
from app.models.user import new_user_document  # noqa: E402
from app.repositories.user_repository import UserRepository  # noqa: E402

get_settings.cache_clear()


@pytest_asyncio.fixture
async def test_db():
    """Connect to isolated MongoDB test database, reset collections, and yield db."""
    get_settings.cache_clear()
    settings = get_settings()
    await db_manager.connect(settings)
    database = db_manager.get_database()

    # Clean slate for each test
    for col in (
        "users",
        "sessions",
        "projects",
        "project_credentials",
        "project_audit_logs",
        "project_media",
    ):
        await database[col].delete_many({})
    await ensure_indexes(database)

    yield database

    for col in (
        "users",
        "sessions",
        "projects",
        "project_credentials",
        "project_audit_logs",
        "project_media",
    ):
        await database[col].delete_many({})
    await db_manager.close()


@pytest_asyncio.fixture
async def app_instance(test_db):
    """Create FastAPI test app instance with clean dependency overrides."""
    settings = get_settings()
    application = create_application(settings=settings)
    yield application
    application.dependency_overrides.clear()


@pytest_asyncio.fixture
async def client(app_instance) -> AsyncIterator[AsyncClient]:
    """Provide an HTTPX AsyncClient wired to the FastAPI ASGI app."""
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(
        transport=transport,
        base_url="http://testserver",
    ) as async_client:
        yield async_client


@pytest_asyncio.fixture
async def seeded_admin(test_db):
    """Insert an active administrator account into the test database."""
    repo = UserRepository(test_db)
    doc = new_user_document(
        full_name="Test Administrator",
        email="admin@example.com",
        password_hash=hash_password("AdminPass123!"),
        role="admin",
        is_active=True,
    )
    return await repo.create_user(doc)


@pytest_asyncio.fixture
async def seeded_user(test_db):
    """Insert an active standard user account into the test database."""
    repo = UserRepository(test_db)
    doc = new_user_document(
        full_name="Standard Member",
        email="member@example.com",
        password_hash=hash_password("MemberPass123!"),
        role="user",
        is_active=True,
    )
    return await repo.create_user(doc)


@pytest_asyncio.fixture
async def inactive_user(test_db):
    """Insert a disabled user account into the test database."""
    repo = UserRepository(test_db)
    doc = new_user_document(
        full_name="Disabled Member",
        email="disabled@example.com",
        password_hash=hash_password("DisabledPass123!"),
        role="user",
        is_active=False,
    )
    return await repo.create_user(doc)
