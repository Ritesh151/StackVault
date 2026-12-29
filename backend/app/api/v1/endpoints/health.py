"""System health check endpoint."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse

from app.core.config import Settings, get_settings
from app.core.responses import error_response, success_response
from app.database.client import db_manager
from app.schemas.common import ApiResponse, ErrorResponse
from app.schemas.health import HealthCheckData

router = APIRouter(tags=["System"])


@router.get(
    "/health",
    response_model=ApiResponse[HealthCheckData],
    responses={503: {"model": ErrorResponse}},
    status_code=status.HTTP_200_OK,
    summary="Verify API and MongoDB health status",
)
async def health_check(
    settings: Settings = Depends(get_settings),
) -> dict | JSONResponse:
    """Check API readiness and live MongoDB connectivity."""
    db_ok = await db_manager.ping()
    payload = HealthCheckData(
        status="healthy" if db_ok else "unhealthy",
        database="connected" if db_ok else "disconnected",
        environment=settings.ENVIRONMENT,
        version=settings.APP_VERSION,
        timestamp=datetime.now(UTC),
    ).model_dump(mode="json")

    if not db_ok:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=error_response(
                message="Database connectivity check failed.",
                code="DATABASE_UNAVAILABLE",
                details=payload,
            ),
        )

    return success_response(
        message="System is healthy.",
        data=payload,
    )
