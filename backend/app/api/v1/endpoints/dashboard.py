"""Dashboard overview endpoints."""

from fastapi import APIRouter, Depends, status

from app.api.v1.dependencies import get_current_user, get_dashboard_service
from app.core.responses import success_response
from app.schemas.auth import UserPublic
from app.schemas.common import ApiResponse
from app.schemas.dashboard import DashboardOverviewData
from app.services.dashboard_service import DashboardService

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get(
    "/overview",
    response_model=ApiResponse[DashboardOverviewData],
    status_code=status.HTTP_200_OK,
    summary="Get authenticated workspace overview",
)
async def get_dashboard_overview(
    current_user: UserPublic = Depends(get_current_user),
    dashboard_service: DashboardService = Depends(get_dashboard_service),
) -> dict:
    """Return real account state, module status, and system overview."""
    overview = await dashboard_service.get_overview(current_user)
    return success_response(
        message="Dashboard overview retrieved.",
        data=overview.model_dump(mode="json"),
    )
