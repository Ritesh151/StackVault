"""Security tests for AES-256-GCM Credential Vault, re-auth reveal, audit logs, and rate limits."""

import os

import pytest

from app.core.rate_limit import rate_limiter
from app.core.vault_crypto import VaultCrypto


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    rate_limiter.reset()
    yield
    rate_limiter.reset()


def test_vault_crypto_aes_gcm_roundtrip_and_tamper_detection():
    key = os.urandom(32)
    crypto = VaultCrypto(key)

    ciphertext = crypto.encrypt("MySecretPass!99", "vault:v1:owner:u1:field:password")
    assert ciphertext.startswith("v1:")
    assert "MySecretPass!99" not in ciphertext

    decrypted = crypto.decrypt(ciphertext, "vault:v1:owner:u1:field:password")
    assert decrypted == "MySecretPass!99"

    # Wrong AAD context must fail authentication
    with pytest.raises(ValueError, match="integrity"):
        crypto.decrypt(ciphertext, "vault:v1:owner:u2:field:password")

    # Tampered ciphertext must fail authentication
    tampered = ciphertext[:-2] + ("AA" if ciphertext[-2:] != "AA" else "BB")
    with pytest.raises(ValueError):
        crypto.decrypt(tampered, "vault:v1:owner:u1:field:password")


@pytest.mark.asyncio
async def test_credential_vault_encryption_masking_reauth_reveal_and_audit(
    client, test_db, seeded_admin
):
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "AdminPass123!"},
    )
    assert login.status_code == 200

    project = (
        await client.post(
            "/api/v1/projects",
            json={
                "name": "Vaulted SaaS App",
                "application_urls": {
                    "mongodb_uri": "mongodb+srv://vaultuser:DbPass123@cluster.example.net/app"
                },
            },
        )
    ).json()["data"]
    project_id = project["id"]

    # Create encrypted credential
    cred_resp = await client.post(
        f"/api/v1/projects/{project_id}/credentials",
        json={
            "title": "Production Admin Login",
            "platform": "Admin Dashboard",
            "login_url": "https://admin.example.com/login",
            "username": "root_admin",
            "email": "ops@example.com",
            "password": "UltraSecretAdminPassword!42",
            "secret": "sk_live_9876543210secretkey",
            "category": "Admin Panel",
            "description": "Primary console credentials",
        },
    )
    assert cred_resp.status_code == 201
    cred = cred_resp.json()["data"]
    cred_id = cred["id"]
    assert cred["has_password"] is True
    assert cred["has_secret"] is True
    assert cred["password_masked"] == "••••••••••••"
    assert "UltraSecretAdminPassword!42" not in str(cred)
    assert "sk_live_9876543210secretkey" not in str(cred)

    # Verify raw MongoDB record stores encrypted ciphertext, never plaintext
    raw_cred = await test_db["project_credentials"].find_one({"title": "Production Admin Login"})
    assert raw_cred is not None
    assert raw_cred["encrypted_password"].startswith("v1:")
    assert raw_cred["encrypted_secret"].startswith("v1:")
    assert "UltraSecretAdminPassword!42" not in str(raw_cred)
    assert "sk_live_9876543210secretkey" not in str(raw_cred)

    # List & get detail never expose plaintext secrets
    list_resp = await client.get(f"/api/v1/projects/{project_id}/credentials")
    assert list_resp.status_code == 200
    assert "UltraSecretAdminPassword!42" not in list_resp.text

    detail_resp = await client.get(f"/api/v1/projects/{project_id}/credentials/{cred_id}")
    assert detail_resp.status_code == 200
    assert "UltraSecretAdminPassword!42" not in detail_resp.text

    # Update metadata without passing password/secret preserves existing encrypted secrets
    upd_resp = await client.put(
        f"/api/v1/projects/{project_id}/credentials/{cred_id}",
        json={
            "title": "Production Admin Console",
            "platform": "Admin Dashboard",
            "category": "Admin Panel",
            "description": "Updated note only",
        },
    )
    assert upd_resp.status_code == 200
    assert upd_resp.json()["data"]["has_password"] is True
    assert upd_resp.json()["data"]["has_secret"] is True

    # Reveal with wrong password must fail with 401
    bad_reveal = await client.post(
        f"/api/v1/projects/{project_id}/credentials/{cred_id}/reveal",
        json={"current_password": "WrongPassword!"},
    )
    assert bad_reveal.status_code == 401
    assert bad_reveal.json()["error"]["code"] == "REAUTH_FAILED"

    # Reveal with valid current user password succeeds & returns secrets
    good_reveal = await client.post(
        f"/api/v1/projects/{project_id}/credentials/{cred_id}/reveal",
        json={"current_password": "AdminPass123!"},
    )
    assert good_reveal.status_code == 200
    assert good_reveal.headers.get("cache-control") == "no-store"
    reveal_data = good_reveal.json()["data"]
    assert reveal_data["password"] == "UltraSecretAdminPassword!42"
    assert reveal_data["secret"] == "sk_live_9876543210secretkey"

    # Reveal MongoDB URI requires valid re-authentication
    bad_db_reveal = await client.post(
        f"/api/v1/projects/{project_id}/reveal-db-uri",
        json={"current_password": "WrongPassword!"},
    )
    assert bad_db_reveal.status_code == 401

    good_db_reveal = await client.post(
        f"/api/v1/projects/{project_id}/reveal-db-uri",
        json={"current_password": "AdminPass123!"},
    )
    assert good_db_reveal.status_code == 200
    assert (
        good_db_reveal.json()["data"]["mongodb_uri"]
        == "mongodb+srv://vaultuser:DbPass123@cluster.example.net/app"
    )

    # Verify audit logs recorded reveal events without logging secrets
    logs_resp = await client.get(f"/api/v1/projects/{project_id}/audit-logs")
    assert logs_resp.status_code == 200
    actions = [entry["action"] for entry in logs_resp.json()["data"]]
    assert "credential.revealed" in actions
    assert "project.db_uri_revealed" in actions
    assert "UltraSecretAdminPassword!42" not in logs_resp.text
    assert "DbPass123" not in logs_resp.text

    # Minimal manual credential (Title + Username + Password only, without platform)
    min_resp = await client.post(
        f"/api/v1/projects/{project_id}/credentials",
        json={
            "title": "Manual Server Login",
            "username": "ritesh_admin",
            "password": "ManualPass!2026",
        },
    )
    assert min_resp.status_code == 201
    min_cred = min_resp.json()["data"]
    assert min_cred["title"] == "Manual Server Login"
    assert min_cred["username"] == "ritesh_admin"
    assert min_cred["platform"] == ""
    assert min_cred["has_password"] is True

    min_reveal = await client.post(
        f"/api/v1/projects/{project_id}/credentials/{min_cred['id']}/reveal",
        json={"current_password": "AdminPass123!"},
    )
    assert min_reveal.status_code == 200
    assert min_reveal.json()["data"]["password"] == "ManualPass!2026"

    # Delete credential
    del_resp = await client.delete(f"/api/v1/projects/{project_id}/credentials/{cred_id}")
    assert del_resp.status_code == 200
    assert (
        await client.get(f"/api/v1/projects/{project_id}/credentials/{cred_id}")
    ).status_code == 404


@pytest.mark.asyncio
async def test_credential_reveal_rate_limit_and_cross_project_idor(
    client, seeded_admin
):
    await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "AdminPass123!"},
    )

    p_a = (await client.post("/api/v1/projects", json={"name": "Project A"})).json()["data"]
    p_b = (await client.post("/api/v1/projects", json={"name": "Project B"})).json()["data"]

    cred_a = (
        await client.post(
            f"/api/v1/projects/{p_a['id']}/credentials",
            json={
                "title": "Project A Secret",
                "platform": "GitHub",
                "password": "SecretA123!",
            },
        )
    ).json()["data"]

    # Accessing Project A's credential through Project B's ID must fail with 404
    cross = await client.get(
        f"/api/v1/projects/{p_b['id']}/credentials/{cred_a['id']}"
    )
    assert cross.status_code == 404

    # 10 reveal attempts succeed; 11th triggers 429 rate limit
    for _ in range(10):
        ok = await client.post(
            f"/api/v1/projects/{p_a['id']}/credentials/{cred_a['id']}/reveal",
            json={"current_password": "AdminPass123!"},
        )
        assert ok.status_code == 200

    throttled = await client.post(
        f"/api/v1/projects/{p_a['id']}/credentials/{cred_a['id']}/reveal",
        json={"current_password": "AdminPass123!"},
    )
    assert throttled.status_code == 429
    assert throttled.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"
