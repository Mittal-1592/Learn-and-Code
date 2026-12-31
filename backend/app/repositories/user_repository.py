from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from pymongo.database import Database

from backend.app.models.user import UserInDB


class UserRepository:

    def __init__(self, database: Database):
        self.collection = database["users"]

    def create_user(self, user: UserInDB) -> str:
        user_data = user.model_dump(mode="python")
        result = self.collection.insert_one(user_data)
        return str(result.inserted_id)

    def get_user_by_email(self, email: str) -> dict[str, Any] | None:
        return self.collection.find_one({
            "email": email.strip().lower()
        })

    def get_all_users(self) -> list[dict[str, Any]]:
        return list(
            self.collection.find(
                {},
                {"password_hash": 0}
            ).sort("created_at", -1)
        )

    def get_user_by_id(self, user_id: ObjectId) -> dict[str, Any] | None:
        return self.collection.find_one(
            {"_id": user_id},
            {"password_hash": 0}
        )

    def deactivate_user(self, user_id: ObjectId) -> bool:
        result = self.collection.update_one(
            {"_id": user_id},
            {
                "$set": {
                    "is_active": False,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )

        return result.modified_count > 0

    def activate_user(self, user_id: ObjectId) -> bool:
        result = self.collection.update_one(
            {"_id": user_id},
            {
                "$set": {
                    "is_active": True,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )

        return result.modified_count > 0
