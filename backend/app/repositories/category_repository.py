
from datetime import datetime, timezone

from bson import ObjectId
from pymongo.database import Database


class CategoryRepository:

    def __init__(self, database: Database):
        self.collection = database["categories"]
        self.products = database["products"]

    def create_category(self, category_data: dict) -> str:
        now = datetime.now(timezone.utc)

        category_data["created_at"] = now
        category_data["updated_at"] = now

        result = self.collection.insert_one(category_data)
        return str(result.inserted_id)

    def get_category_by_id(self, category_id: ObjectId):
        return self.collection.find_one({
            "_id": category_id
        })

    def get_category_by_name(self, normalized_name: str):
        return self.collection.find_one({
            "normalized_name": normalized_name
        })

    def get_all_categories(self):
        return list(
            self.collection.find({}).sort("name", 1)
        )

    def update_category(
        self,
        category_id: ObjectId,
        update_data: dict
    ) -> bool:
        update_data["updated_at"] = datetime.now(timezone.utc)

        result = self.collection.update_one(
            {"_id": category_id},
            {"$set": update_data}
        )

        return result.matched_count > 0

    def category_has_products(self, category_id: ObjectId) -> bool:
        return self.products.count_documents({
            "category_id": category_id,
            "is_active": True
        }) > 0

    def delete_category(self, category_id: ObjectId) -> bool:
        result = self.collection.delete_one({
            "_id": category_id
        })

        return result.deleted_count > 0
