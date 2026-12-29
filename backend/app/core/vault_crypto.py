"""AES-256-GCM authenticated encryption for project vault secrets and DB URIs."""

import base64
import os
from urllib.parse import urlsplit, urlunsplit

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


class VaultCrypto:
    """Encrypts and decrypts vault secrets using AES-256-GCM with AAD binding."""

    _PREFIX = "v1:"
    _NONCE_SIZE = 12

    def __init__(self, key_bytes: bytes) -> None:
        if len(key_bytes) != 32:
            raise ValueError("AES-256-GCM requires a 32-byte key.")
        self._aesgcm = AESGCM(key_bytes)

    def encrypt(self, plaintext: str, aad_context: str) -> str:
        """Encrypt UTF-8 plaintext with a random 96-bit nonce and AAD context."""
        nonce = os.urandom(self._NONCE_SIZE)
        aad = aad_context.encode("utf-8")
        ciphertext = self._aesgcm.encrypt(nonce, plaintext.encode("utf-8"), aad)
        encoded = base64.urlsafe_b64encode(nonce + ciphertext).decode("ascii")
        return f"{self._PREFIX}{encoded}"

    def decrypt(self, token: str, aad_context: str) -> str:
        """Decrypt and authenticate ciphertext token; raise ValueError on tampering."""
        if not token.startswith(self._PREFIX):
            raise ValueError("Unsupported ciphertext envelope version.")
        encoded = token[len(self._PREFIX) :]
        try:
            raw = base64.urlsafe_b64decode(encoded.encode("ascii"))
        except Exception as exc:
            raise ValueError("Malformed encrypted payload.") from exc

        if len(raw) <= self._NONCE_SIZE:
            raise ValueError("Encrypted payload too short.")

        nonce = raw[: self._NONCE_SIZE]
        ciphertext = raw[self._NONCE_SIZE :]
        try:
            plaintext_bytes = self._aesgcm.decrypt(
                nonce, ciphertext, aad_context.encode("utf-8")
            )
        except InvalidTag as exc:
            raise ValueError("Vault integrity verification failed.") from exc

        return plaintext_bytes.decode("utf-8")


def build_vault_aad(owner_id: str, field_name: str) -> str:
    """Build deterministic AAD context bound to owner and field name."""
    return f"vault:v1:owner:{owner_id}:field:{field_name}"


def mask_mongodb_uri(uri: str) -> str:
    """Mask embedded credentials in a MongoDB URI for safe non-reveal display."""
    try:
        parsed = urlsplit(uri)
    except ValueError:
        return "••••••••"

    if parsed.username or parsed.password:
        host = parsed.hostname or ""
        port = f":{parsed.port}" if parsed.port else ""
        masked_netloc = f"••••:••••@{host}{port}"
        return urlunsplit(
            (parsed.scheme, masked_netloc, parsed.path, parsed.query, parsed.fragment)
        )
    if parsed.netloc:
        return urlunsplit(
            (parsed.scheme, f"••••@{parsed.hostname or ''}", parsed.path, "", "")
        )
    return "••••••••"
