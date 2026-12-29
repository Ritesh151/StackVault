"""Tests for Project Management CRUD, uploads, filters, pagination, and lifecycle."""

import shutil

import pytest

from app.core.config import get_settings
from app.core.rate_limit import rate_limiter
from app.core.security import hash_password
from app.models.user import new_user_document
from app.repositories.user_repository import UserRepository


@pytest.fixture(autouse=True)
def reset_rate_limiter_and_uploads():
    rate_limiter.reset()
    yield
    rate_limiter.reset()
    upload_dir = get_settings().UPLOAD_DIR
    shutil.rmtree(upload_dir, ignore_errors=True)


async def _login(client, email: str, password: str) -> None:
    resp = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_projects_require_authentication(client):
    assert (await client.get("/api/v1/projects")).status_code == 401
    assert (
        await client.post("/api/v1/projects", json={"name": "Unauth"})
    ).status_code == 401


@pytest.mark.asyncio
async def test_create_project_encrypts_db_uri_and_masks_response(
    client, test_db, seeded_admin
):
    await _login(client, "admin@example.com", "AdminPass123!")

    payload = {
        "name": "Acme Analytics Portal",
        "description": "Internal BI and SaaS analytics platform",
        "category": "SaaS Platform",
        "status": "Active",
        "start_date": "2026-01-15",
        "tags": ["analytics", "saas", "Analytics"],
        "technologies": {
            "frontend": ["Next.js", "TypeScript"],
            "backend": ["Python", "FastAPI"],
            "database": ["MongoDB", "Redis"],
            "additional": ["Docker", "Tailwind CSS"],
        },
        "servers": [
            {
                "provider": "DigitalOcean",
                "server_name": "prod-app-01",
                "ip_address": "192.0.2.10",
                "hostname": "app.example.com",
                "operating_system": "Ubuntu 24.04 LTS",
                "region": "nyc3",
                "ssh_port": 22,
                "deployment_method": "Docker Compose",
                "dashboard_url": "https://cloud.digitalocean.com/droplets/1",
                "notes": "Primary API droplet",
            }
        ],
        "application_urls": {
            "frontend_production_url": "https://app.example.com",
            "backend_production_url": "https://api.example.com",
            "backend_api_docs_url": "https://api.example.com/docs",
            "database_provider": "MongoDB Atlas",
            "database_name": "acme_prod",
            "mongodb_uri": "mongodb+srv://dbuser:SuperSecretPass99@cluster0.example.net/acme_prod",
            "github_repository_url": "https://github.com/acme/portal",
        },
        "technical_notes": {
            "installation_commands": "pip install -r requirements.txt",
            "deployment_instructions": "docker compose up -d --build",
        },
    }

    create_resp = await client.post("/api/v1/projects", json=payload)
    assert create_resp.status_code == 201
    created = create_resp.json()["data"]
    assert created["slug"] == "acme-analytics-portal"
    assert created["tags"] == ["analytics", "saas"]
    assert created["application_urls"]["has_mongodb_uri"] is True
    assert "SuperSecretPass99" not in str(created)
    assert "••••" in created["application_urls"]["mongodb_uri_masked"]

    # Inspect raw MongoDB document to verify DB URI is encrypted at rest
    raw_doc = await test_db["projects"].find_one({"slug": "acme-analytics-portal"})
    assert raw_doc is not None
    assert "mongodb_uri" not in raw_doc["application_urls"]
    assert raw_doc["application_urls"]["encrypted_mongodb_uri"].startswith("v1:")
    assert "SuperSecretPass99" not in str(raw_doc)


@pytest.mark.asyncio
async def test_project_validation_blocks_xss_urls_and_ssh_private_keys(
    client, seeded_admin
):
    await _login(client, "admin@example.com", "AdminPass123!")

    # Reject javascript: URL
    bad_url_resp = await client.post(
        "/api/v1/projects",
        json={
            "name": "Bad URL Project",
            "application_urls": {"live_application_url": "javascript:alert(1)"},
        },
    )
    assert bad_url_resp.status_code == 422

    # Reject SSH private key material in server notes
    ssh_key_resp = await client.post(
        "/api/v1/projects",
        json={
            "name": "Bad Key Project",
            "servers": [
                {
                    "provider": "AWS",
                    "server_name": "ec2-1",
                    "notes": "-----BEGIN OPENSSH PRIVATE KEY-----\nabc123\n-----END OPENSSH PRIVATE KEY-----",
                }
            ],
        },
    )
    assert ssh_key_resp.status_code == 422

    # Reject invalid IP and end_date < start_date
    bad_date_resp = await client.post(
        "/api/v1/projects",
        json={
            "name": "Date Order Project",
            "start_date": "2026-06-01",
            "end_date": "2026-05-01",
        },
    )
    assert bad_date_resp.status_code == 422


@pytest.mark.asyncio
async def test_image_upload_validation_and_authorized_media_serving(
    client, test_db, seeded_user
):
    # Create a second regular user to verify media authorization isolation
    repo = UserRepository(test_db)
    await repo.create_user(
        new_user_document(
            full_name="Other User",
            email="other@example.com",
            password_hash=hash_password("OtherPass123!"),
            role="user",
            is_active=True,
        )
    )

    await _login(client, "member@example.com", "MemberPass123!")

    # Reject invalid extension
    bad_ext = await client.post(
        "/api/v1/projects/upload-image",
        files={"file": ("payload.svg", b"<svg></svg>", "image/svg+xml")},
    )
    assert bad_ext.status_code == 400
    assert bad_ext.json()["error"]["code"] == "INVALID_IMAGE_TYPE"

    # Reject spoofed PNG containing script bytes
    spoofed = await client.post(
        "/api/v1/projects/upload-image",
        files={"file": ("evil.png", b"<script>alert(1)</script>", "image/png")},
    )
    assert spoofed.status_code == 400
    assert spoofed.json()["error"]["code"] == "INVALID_IMAGE_CONTENT"

    # Upload genuine PNG header bytes
    valid_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR" + b"\x00" * 32
    ok_upload = await client.post(
        "/api/v1/projects/upload-image",
        files={"file": ("thumb.png", valid_png, "image/png")},
    )
    assert ok_upload.status_code == 201
    image_url = ok_upload.json()["data"]["image_url"]
    assert image_url.startswith("/api/v1/projects/media/")

    # Owner can fetch image
    owner_media = await client.get(image_url)
    assert owner_media.status_code == 200
    assert owner_media.headers["content-type"] == "image/png"

    # Create project referencing the image
    create_resp = await client.post(
        "/api/v1/projects",
        json={"name": "Media Project", "image_url": image_url},
    )
    assert create_resp.status_code == 201

    # Different non-admin user cannot access the image
    await _login(client, "other@example.com", "OtherPass123!")
    other_media = await client.get(image_url)
    assert other_media.status_code == 403


@pytest.mark.asyncio
async def test_search_filter_sort_pagination_and_lifecycle_actions(
    client, seeded_admin
):
    await _login(client, "admin@example.com", "AdminPass123!")

    p1 = (
        await client.post(
            "/api/v1/projects",
            json={
                "name": "Zeta Billing Engine",
                "status": "Active",
                "technologies": {
                    "frontend": ["Next.js"],
                    "backend": ["FastAPI"],
                    "database": ["MongoDB"],
                },
                "application_urls": {
                    "mongodb_uri": "mongodb://user:pass@localhost:27017/zeta"
                },
            },
        )
    ).json()["data"]

    p2 = (
        await client.post(
            "/api/v1/projects",
            json={
                "name": "Alpha CRM Portal",
                "status": "In Development",
                "technologies": {
                    "frontend": ["React.js"],
                    "backend": ["Node.js"],
                    "database": ["PostgreSQL"],
                },
            },
        )
    ).json()["data"]

    p3 = (
        await client.post(
            "/api/v1/projects",
            json={
                "name": "Legacy Warehouse",
                "status": "Archived",
                "technologies": {
                    "frontend": ["Vue.js"],
                    "backend": ["Django"],
                    "database": ["MySQL"],
                },
            },
        )
    ).json()["data"]

    # Stats & pagination
    page1 = (await client.get("/api/v1/projects?sort=alphabetical&page=1&page_size=2")).json()["data"]
    assert page1["stats"] == {
        "total_projects": 3,
        "active_projects": 1,
        "archived_projects": 1,
    }
    assert page1["total"] == 3
    assert page1["total_pages"] == 2
    assert [item["name"] for item in page1["items"]] == [
        "Alpha CRM Portal",
        "Legacy Warehouse",
    ]

    # Search by technology
    by_tech = (await client.get("/api/v1/projects?search=FastAPI")).json()["data"]
    assert by_tech["total"] == 1
    assert by_tech["items"][0]["id"] == p1["id"]

    # Filter by database
    by_db = (await client.get("/api/v1/projects?database_tech=PostgreSQL")).json()["data"]
    assert by_db["total"] == 1
    assert by_db["items"][0]["id"] == p2["id"]

    # Update project WITHOUT resending mongodb_uri preserves encrypted URI
    upd_resp = await client.put(
        f"/api/v1/projects/{p1['id']}",
        json={
            "name": "Zeta Billing Engine v2",
            "status": "Active",
            "technologies": p1["technologies"],
            "application_urls": {"database_name": "zeta_v2"},
        },
    )
    assert upd_resp.status_code == 200
    assert upd_resp.json()["data"]["application_urls"]["has_mongodb_uri"] is True

    # Duplicate project
    dup_resp = await client.post(f"/api/v1/projects/{p1['id']}/duplicate")
    assert dup_resp.status_code == 201
    dup_data = dup_resp.json()["data"]
    assert dup_data["name"] == "Zeta Billing Engine v2 (Copy)"
    assert dup_data["slug"] == "zeta-billing-engine-copy"
    assert dup_data["application_urls"]["has_mongodb_uri"] is True

    # Archive & restore toggle
    arch_resp = await client.patch(f"/api/v1/projects/{p2['id']}/archive")
    assert arch_resp.status_code == 200
    assert arch_resp.json()["data"]["status"] == "Archived"
    assert arch_resp.json()["data"]["archived_at"] is not None

    restore_resp = await client.patch(f"/api/v1/projects/{p2['id']}/archive")
    assert restore_resp.status_code == 200
    assert restore_resp.json()["data"]["status"] == "In Development"
    assert restore_resp.json()["data"]["archived_at"] is None

    # Delete project
    del_resp = await client.delete(f"/api/v1/projects/{p3['id']}")
    assert del_resp.status_code == 200
    assert (await client.get(f"/api/v1/projects/{p3['id']}")).status_code == 404


@pytest.mark.asyncio
async def test_project_ownership_isolation_prevents_idor(
    client, test_db, seeded_user
):
    repo = UserRepository(test_db)
    await repo.create_user(
        new_user_document(
            full_name="Second User",
            email="user2@example.com",
            password_hash=hash_password("User2Pass123!"),
            role="user",
            is_active=True,
        )
    )

    await _login(client, "member@example.com", "MemberPass123!")
    proj = (
        await client.post("/api/v1/projects", json={"name": "User1 Private Project"})
    ).json()["data"]

    await _login(client, "user2@example.com", "User2Pass123!")
    assert (await client.get(f"/api/v1/projects/{proj['id']}")).status_code == 403
    assert (
        await client.put(
            f"/api/v1/projects/{proj['id']}", json={"name": "Hijacked"}
        )
    ).status_code == 403
    assert (await client.delete(f"/api/v1/projects/{proj['id']}")).status_code == 403
    assert (
        await client.post(f"/api/v1/projects/{proj['id']}/duplicate")
    ).status_code == 403
    assert (
        await client.patch(f"/api/v1/projects/{proj['id']}/archive")
    ).status_code == 403
