from datetime import datetime, timezone

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from backend.app.models.user import UserCreate, UserInDB, UserRole
from backend.app.repositories.user_repository import UserRepository
from backend.app.utils.password import hash_password


class UserAlreadyExistsError(Exception):
    pass


class UserNotFoundError(Exception):
    pass


class UserService:

    def __init__(self, user_repository: UserRepository):
        self.user_repository = user_repository

    def create_user(
        self,
        user_data: UserCreate,
        role: UserRole = UserRole.CASHIER
    ) -> str:

        email = str(user_data.email).strip().lower()

        user = UserInDB(
            email=email,
            password_hash=hash_password(user_data.password),
            role=role,
            is_active=True,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )

        try:
            return self.user_repository.create_user(user)
        except DuplicateKeyError:
            raise UserAlreadyExistsError(
                "A user with this email already exists."
            )

    def get_all_users(self):
        return self.user_repository.get_all_users()

    def get_user_by_id(self, user_id: ObjectId):
        user = self.user_repository.get_user_by_id(user_id)

        if not user:
            raise UserNotFoundError("User not found.")

        return user

    def deactivate_user(self, user_id: ObjectId) -> bool:
        user = self.user_repository.get_user_by_id(user_id)

        if not user:
            raise UserNotFoundError("User not found.")

        if not user["is_active"]:
            return False

        self.user_repository.deactivate_user(user_id)
        return True

    def activate_user(self, user_id: ObjectId) -> bool:
        user = self.user_repository.get_user_by_id(user_id)

        if not user:
            raise UserNotFoundError("User not found.")

        if user["is_active"]:
            return False

        self.user_repository.activate_user(user_id)
        return True
