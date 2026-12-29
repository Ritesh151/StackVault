"""Consistent JSON response formatting helpers."""

from typing import Any


def success_response(
    message: str,
    data: Any = None,
) -> dict[str, Any]:
    """Build a standardized success JSON payload."""
    return {
        "success": True,
        "message": message,
        "data": data,
    }


def error_response(
    message: str,
    code: str,
    details: Any = None,
) -> dict[str, Any]:
    """Build a standardized error JSON payload."""
    error_payload: dict[str, Any] = {"code": code}
    if details is not None:
        error_payload["details"] = details

    return {
        "success": False,
        "message": message,
        "error": error_payload,
    }
