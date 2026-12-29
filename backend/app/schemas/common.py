"""Shared API response envelope schemas."""

from typing import Any, Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """Standardized API success response."""

    success: bool = True
    message: str
    data: T | None = None


class ErrorDetail(BaseModel):
    """Structured error information."""

    code: str
    details: Any = None


class ErrorResponse(BaseModel):
    """Standardized API error response."""

    success: bool = False
    message: str
    error: ErrorDetail
