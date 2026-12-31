
from fastapi import HTTPException, status

from backend.app.repositories.user_repository import UserRepository
from backend.app.utils.password import verify_password
from backend.app.utils.jwt import create_access_token


class AuthService:

    def __init__(self, user_repository: UserRepository):
        self.user_repository = user_repository

    def login(self, email: str, password: str) -> str:
        user = self.user_repository.get_user_by_email(
            email.strip().lower()
        )

        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )

        if not verify_password(password, user["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )

        if not user.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account is inactive"
            )

        return create_access_token(
            user_id=str(user["_id"]),
            role=user["role"]
        )
