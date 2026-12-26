
from fastapi import APIRouter, Depends, Request

from backend.app.repositories.dashboard_repository import (
    DashboardRepository
)
from backend.app.services.dashboard_service import DashboardService
from backend.app.utils.auth_dependencies import get_current_user


router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"]
)


def get_dashboard_service(request: Request):
    repository = DashboardRepository(
        request.app.state.database
    )
    return DashboardService(repository)


@router.get("/overview")
def get_dashboard_overview(
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    service = get_dashboard_service(request)
    return service.get_overview()
