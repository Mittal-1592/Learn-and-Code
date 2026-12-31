
from datetime import datetime, timezone

from bson import ObjectId


class SupplierRepository:
    def __init__(self, database):
        self.collection = database["suppliers"]
        self.products_collection = database["products"]

    def create_supplier(self, supplier_data):
        now = datetime.now(timezone.utc)

        supplier_data["is_active"] = True
        supplier_data["created_at"] = now
        supplier_data["updated_at"] = now

        result = self.collection.insert_one(supplier_data)

        return self.get_supplier_by_id(result.inserted_id)

    def get_supplier_by_id(self, supplier_id):
        if isinstance(supplier_id, str):
            if not ObjectId.is_valid(supplier_id):
                return None
            supplier_id = ObjectId(supplier_id)

        return self.collection.find_one({"_id": supplier_id})

    def get_supplier_by_name(self, normalized_name):
        return self.collection.find_one(
            {"normalized_name": normalized_name}
        )

    def get_supplier_by_email(self, normalized_email):
        if not normalized_email:
            return None

        return self.collection.find_one(
            {"normalized_email": normalized_email}
        )

    def get_all_suppliers(self, include_inactive=False):
        query = {}

        if not include_inactive:
            query["is_active"] = True

        return list(self.collection.find(query).sort("name", 1))

    def update_supplier(self, supplier_id, update_data):
        if isinstance(supplier_id, str):
            if not ObjectId.is_valid(supplier_id):
                return None
            supplier_id = ObjectId(supplier_id)

        update_data["updated_at"] = datetime.now(timezone.utc)

        result = self.collection.update_one(
            {"_id": supplier_id, "is_active": True},
            {"$set": update_data}
        )

        if result.matched_count == 0:
            return None

        return self.get_supplier_by_id(supplier_id)

    def supplier_has_products(self, supplier_id):
        if isinstance(supplier_id, str):
            if not ObjectId.is_valid(supplier_id):
                return False
            supplier_id = ObjectId(supplier_id)

        product = self.products_collection.find_one({
            "supplier_id": supplier_id,
            "is_active": True
        })

        return product is not None

    def deactivate_supplier(self, supplier_id):
        if isinstance(supplier_id, str):
            if not ObjectId.is_valid(supplier_id):
                return False
            supplier_id = ObjectId(supplier_id)

        result = self.collection.update_one(
            {"_id": supplier_id, "is_active": True},
            {
                "$set": {
                    "is_active": False,
                    "updated_at": datetime.now(timezone.utc)
                }
            }
        )

        return result.modified_count == 1
