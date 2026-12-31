
from bson import ObjectId
from bson.errors import InvalidId
from pymongo.errors import DuplicateKeyError

from backend.app.repositories.product_repository import ProductRepository


class ProductAlreadyExistsError(Exception):
    pass


class ProductNotFoundError(Exception):
    pass


class InvalidCategoryError(Exception):
    pass


class InvalidProductDataError(Exception):
    pass


class InsufficientStockError(Exception):
    pass


class ProductService:

    def __init__(self, repository: ProductRepository):
        self.repository = repository

    def _validate_category(self, category_id: str) -> ObjectId:
        try:
            object_id = ObjectId(category_id)
        except (InvalidId, TypeError):
            raise InvalidCategoryError("Invalid category ID.")

        if not self.repository.get_category_by_id(object_id):
            raise InvalidCategoryError("Category not found.")

        return object_id

    
    def _validate_supplier_id(self, supplier_id):
        if supplier_id is None:
            return None

        try:
            supplier_object_id = ObjectId(supplier_id)
        except (InvalidId, TypeError):
            raise InvalidProductDataError("Invalid supplier ID.")

        supplier = self.repository.get_active_supplier_by_id(
            supplier_object_id
        )

        if not supplier:
            raise InvalidProductDataError(
                "Supplier not found or inactive."
            )

        return supplier_object_id


    def create_product(self, product_data: dict) -> str:
        product_data = product_data.copy()

        product_data["sku"] = product_data["sku"].strip().upper()

        product_data["category_id"] = self._validate_category(
            product_data["category_id"]
        )

        product_data["supplier_id"] = self._validate_supplier_id(
            product_data.get("supplier_id")
        )

        if self.repository.get_product_by_sku(product_data["sku"]):
            raise ProductAlreadyExistsError(
                "A product with this SKU already exists."
            )

        try:
            return self.repository.create_product(product_data)
        except DuplicateKeyError:
            raise ProductAlreadyExistsError(
                "A product with this SKU already exists."
            )

    def get_all_products(
        self,
        search=None,
        category_id=None,
        low_stock=False
    ):
        object_category_id = None

        if category_id:
            try:
                object_category_id = ObjectId(category_id)
            except (InvalidId, TypeError):
                raise InvalidCategoryError("Invalid category ID.")

        return self.repository.get_all_products(
            search=search,
            category_id=object_category_id,
            low_stock=low_stock
        )

    def get_product_by_id(self, product_id: ObjectId):
        product = self.repository.get_product_by_id(product_id)

        if not product:
            raise ProductNotFoundError("Product not found.")

        return product

    def update_product(
        self,
        product_id: ObjectId,
        update_data: dict
    ):
        self.get_product_by_id(product_id)

        update_data = update_data.copy()

        if "category_id" in update_data:
            update_data["category_id"] = self._validate_category(
                update_data["category_id"]
            )

        if "supplier_id" in update_data:
            update_data["supplier_id"] = self._validate_supplier_id(
                update_data["supplier_id"]
            )

        if "sku" in update_data:
            update_data["sku"] = update_data["sku"].strip().upper()

            existing = self.repository.get_product_by_sku(
                update_data["sku"]
            )

            if existing and existing["_id"] != product_id:
                raise ProductAlreadyExistsError(
                    "A product with this SKU already exists."
                )

        try:
            self.repository.update_product(product_id, update_data)
        except DuplicateKeyError:
            raise ProductAlreadyExistsError(
                "A product with this SKU already exists."
            )

        return self.get_product_by_id(product_id)

    def deactivate_product(self, product_id: ObjectId):
        self.get_product_by_id(product_id)

        self.repository.deactivate_product(product_id)

        return True

    def adjust_stock(
        self,
        product_id: ObjectId,
        change: int,
        reason: str,
        adjusted_by: ObjectId
    ):
        self.get_product_by_id(product_id)

        if change == 0:
            raise InvalidProductDataError(
                "Stock adjustment cannot be zero."
            )

        if not reason.strip():
            raise InvalidProductDataError(
                "Stock adjustment reason is required."
            )

        updated = self.repository.adjust_stock_with_audit(
            product_id,
            change,
            {
                "product_id": product_id,
                "change": change,
                "reason": reason.strip(),
                "adjusted_by": adjusted_by
            }
        )

        if not updated:
            raise InsufficientStockError(
                "Stock adjustment failed. Check available quantity."
            )

        return self.get_product_by_id(product_id)