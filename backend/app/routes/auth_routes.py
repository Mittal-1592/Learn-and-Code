
from fastapi import APIRouter, Request

from backend.app.models.auth import LoginRequest, TokenResponse
from backend.app.repositories.user_repository import UserRepository
from backend.app.services.auth_service import AuthService
from fastapi import Depends

from backend.app.models.user import UserResponse
from backend.app.utils.auth_dependencies import get_current_user


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


@router.post("/login", response_model=TokenResponse)
def login(login_data: LoginRequest, request: Request):
    database = request.app.state.database

    user_repository = UserRepository(database)
    auth_service = AuthService(user_repository)

    access_token = auth_service.login(
        email=str(login_data.email),
        password=login_data.password
    )

    return TokenResponse(access_token=access_token)


@router.get("/me", response_model=UserResponse)
def get_my_profile(
    current_user: dict = Depends(get_current_user)
):
    return UserResponse(
        id=str(current_user["_id"]),
        email=current_user["email"],
        role=current_user["role"],
        is_active=current_user["is_active"],
        created_at=current_user["created_at"],
        updated_at=current_user["updated_at"]
    )

