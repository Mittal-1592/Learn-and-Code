# Complete code will be written here

import re
from datetime import datetime, timezone

from bson import ObjectId
from pymongo.database import Database


class ProductRepository:

    def __init__(self, database: Database, client):
        self.client = client
        self.collection = database["products"]
        self.categories = database["categories"]
        self.suppliers = database["suppliers"]
        self.stock_adjustments = database["stock_adjustments"]

    def create_product(self, product_data: dict) -> str:
        now = datetime.now(timezone.utc)

        product_data["created_at"] = now
        product_data["updated_at"] = now
        product_data["is_active"] = True

        result = self.collection.insert_one(product_data)
        return str(result.inserted_id)

    def get_product_by_id(self, product_id: ObjectId):
        return self.collection.find_one({
            "_id": product_id,
            "is_active": True
        })

    def get_product_by_sku(self, sku: str):
        return self.collection.find_one({
            "sku": sku.strip().upper(),
            "is_active": True
        })

    def get_all_products(
        self,
        search: str = None,
        category_id: ObjectId = None,
        low_stock: bool = False
    ):
        query = {"is_active": True}

        if search:
            search_pattern = re.escape(search.strip())
            query["$or"] = [
                {"name": {"$regex": search_pattern, "$options": "i"}},
                {"sku": {"$regex": search_pattern, "$options": "i"}}
            ]

        if category_id:
            query["category_id"] = category_id

        if low_stock:
            query["$expr"] = {
                "$lte": ["$quantity", "$reorder_level"]
            }

        return list(
            self.collection.find(query).sort("name", 1)
        )

    def update_product(
        self,
        product_id: ObjectId,
        update_data: dict
    ) -> bool:
        update_data["updated_at"] = datetime.now(timezone.utc)

        result = self.collection.update_one(
            {
                "_id": product_id,
                "is_active": True
            },
            {"$set": update_data}
        )

        return result.matched_count > 0

    def deactivate_product(self, product_id: ObjectId) -> bool:
        result = self.collection.update_one(
            {
                "_id": product_id,
                "is_active": True
            },
            {
                "$set": {
                    "is_active": False,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )

        return result.modified_count > 0

    def adjust_stock_with_audit(
        self,
        product_id: ObjectId,
        change: int,
        adjustment_data: dict
    ) -> bool:

        with self.client.start_session() as session:
            with session.start_transaction():

                result = self.collection.update_one(
                    {
                        "_id": product_id,
                        "is_active": True,
                        "quantity": {"$gte": max(0, -change)}
                    },
                    {
                        "$inc": {"quantity": change},
                        "$set": {
                            "updated_at": datetime.now(timezone.utc)
                        }
                    },
                    session=session
                )

                if result.matched_count == 0:
                    return False

                adjustment_data["created_at"] = datetime.now(timezone.utc)

                self.stock_adjustments.insert_one(
                    adjustment_data,
                    session=session
                )

        return True

    def get_category_by_id(self, category_id: ObjectId):
        return self.categories.find_one({
            "_id": category_id
        })

    def get_active_supplier_by_id(self, supplier_id: ObjectId):
        suppliers = self.collection.database["suppliers"]

        return suppliers.find_one({
            "_id": supplier_id,
            "is_active": True
        })

    def get_category_by_name(self, name: str):
        normalized_name = name.strip().casefold()
        return self.categories.find_one({
            "normalized_name": normalized_name
        })

    def category_has_products(self, category_id: ObjectId) -> bool:
        return self.collection.count_documents({
            "category_id": category_id,
            "is_active": True
        }) > 0
