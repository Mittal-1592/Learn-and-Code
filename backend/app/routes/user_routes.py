
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, status

from backend.app.models.user import UserCreate, UserResponse
from backend.app.repositories.user_repository import UserRepository
from backend.app.services.user_service import (
    UserService,
    UserAlreadyExistsError,
    UserNotFoundError
)
from backend.app.utils.auth_dependencies import require_admin


router = APIRouter(
    prefix="/api/users",
    tags=["User Management"],
    dependencies=[Depends(require_admin)]
)


def get_user_service(request: Request):
    repository = UserRepository(request.app.state.database)
    return UserService(repository)


@router.post(
    "",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def create_user(user_data: UserCreate, request: Request):
    service = get_user_service(request)

    try:
        user_id = service.create_user(user_data)
        user = service.get_user_by_id(ObjectId(user_id))

        return UserResponse(
            id=str(user["_id"]),
            email=user["email"],
            role=user["role"],
            is_active=user["is_active"],
            created_at=user["created_at"],
            updated_at=user["updated_at"]
        )

    except UserAlreadyExistsError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error)
        )


@router.get("", response_model=list[UserResponse])
def get_all_users(request: Request):
    service = get_user_service(request)
    users = service.get_all_users()

    return [
        UserResponse(
            id=str(user["_id"]),
            email=user["email"],
            role=user["role"],
            is_active=user["is_active"],
            created_at=user["created_at"],
            updated_at=user["updated_at"]
        )
        for user in users
    ]


@router.get("/{user_id}", response_model=UserResponse)
def get_user_by_id(user_id: str, request: Request):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )

    service = get_user_service(request)

    try:
        user = service.get_user_by_id(ObjectId(user_id))

        return UserResponse(
            id=str(user["_id"]),
            email=user["email"],
            role=user["role"],
            is_active=user["is_active"],
            created_at=user["created_at"],
            updated_at=user["updated_at"]
        )

    except UserNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error)
        )


@router.patch("/{user_id}/deactivate")
def deactivate_user(
    user_id: str,
    request: Request,
    current_user: dict = Depends(require_admin)
):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )

    service = get_user_service(request)

    try:
        target_user_id = ObjectId(user_id)

        target_user = service.get_user_by_id(target_user_id)

        if target_user["_id"] == current_user["_id"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot deactivate your own account."
            )

        if target_user["role"] == "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin accounts cannot be deactivated."
            )

        deactivated = service.deactivate_user(target_user_id)

        if not deactivated:
            return {"message": "User is already inactive."}

        return {"message": "User deactivated successfully."}

    except UserNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error)
        )


@router.patch("/{user_id}/activate")
def activate_user(
    user_id: str,
    request: Request
):
    if not ObjectId.is_valid(user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID"
        )

    service = get_user_service(request)

    try:
        target_user_id = ObjectId(user_id)

        target_user = service.get_user_by_id(target_user_id)

        if target_user["role"] == "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin accounts cannot be activated through this endpoint."
            )

        activated = service.activate_user(target_user_id)

        if not activated:
            return {"message": "User is already active."}

        return {"message": "User activated successfully."}

    except UserNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error)
        )
