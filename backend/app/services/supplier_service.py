
from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from backend.app.repositories.supplier_repository import SupplierRepository


class SupplierAlreadyExistsError(Exception):
    pass


class SupplierNotFoundError(Exception):
    pass


class SupplierInUseError(Exception):
    pass


class SupplierValidationError(Exception):
    pass


class SupplierService:

    def __init__(self, repository: SupplierRepository):
        self.repository = repository

    def create_supplier(self, supplier_data: dict) -> str:
        data = supplier_data.copy()

        data["name"] = data["name"].strip()
        data["phone"] = data["phone"].strip()

        if len(data["name"]) < 2:
            raise SupplierValidationError(
                "Supplier name must contain at least 2 characters."
            )

        normalized_name = data["name"].casefold()

        if self.repository.get_supplier_by_name(normalized_name):
            raise SupplierAlreadyExistsError(
                "A supplier with this name already exists."
            )

        data["normalized_name"] = normalized_name

        if data.get("email"):
            data["email"] = data["email"].strip().lower()
            data["normalized_email"] = data["email"]

            if self.repository.get_supplier_by_email(data["normalized_email"]):
                raise SupplierAlreadyExistsError(
                    "A supplier with this email already exists."
                )

        if data.get("contact_person"):
            data["contact_person"] = data["contact_person"].strip()

        if data.get("address"):
            data["address"] = data["address"].strip()

        try:
            supplier = self.repository.create_supplier(data)
            return str(supplier["_id"])
        except DuplicateKeyError:
            raise SupplierAlreadyExistsError(
                "A supplier with these details already exists."
            )

    def get_all_suppliers(self):
        return self.repository.get_all_suppliers()

    def get_supplier_by_id(self, supplier_id):
        supplier = self.repository.get_supplier_by_id(supplier_id)

        if not supplier or not supplier.get("is_active", False):
            raise SupplierNotFoundError("Supplier not found.")

        return supplier

    def update_supplier(self, supplier_id, update_data: dict):
        self.get_supplier_by_id(supplier_id)

        data = update_data.copy()

        if not data:
            raise SupplierValidationError(
                "Provide at least one field to update."
            )

        if "name" in data:
            if data["name"] is None:
                raise SupplierValidationError(
                    "Supplier name cannot be empty."
                )

            data["name"] = data["name"].strip()

            if len(data["name"]) < 2:
                raise SupplierValidationError(
                    "Supplier name must contain at least 2 characters."
                )

            normalized_name = data["name"].casefold()
            existing = self.repository.get_supplier_by_name(normalized_name)

            if existing and existing["_id"] != ObjectId(supplier_id):
                raise SupplierAlreadyExistsError(
                    "A supplier with this name already exists."
                )

            data["normalized_name"] = normalized_name

        if "phone" in data:
            if data["phone"] is None or len(data["phone"].strip()) < 10:
                raise SupplierValidationError(
                    "A valid phone number is required."
                )
            data["phone"] = data["phone"].strip()

        if "email" in data:
            if data["email"]:
                data["email"] = data["email"].strip().lower()
                normalized_email = data["email"]

                existing = self.repository.get_supplier_by_email(
                    normalized_email
                )

                if existing and existing["_id"] != ObjectId(supplier_id):
                    raise SupplierAlreadyExistsError(
                        "A supplier with this email already exists."
                    )

                data["normalized_email"] = normalized_email
            else:
                data["email"] = None
                data["normalized_email"] = None

        for field in ("contact_person", "address"):
            if field in data and data[field] is not None:
                data[field] = data[field].strip()

        try:
            updated_supplier = self.repository.update_supplier(
                supplier_id,
                data
            )

            if not updated_supplier:
                raise SupplierNotFoundError("Supplier not found.")

            return updated_supplier

        except DuplicateKeyError:
            raise SupplierAlreadyExistsError(
                "A supplier with these details already exists."
            )

    def deactivate_supplier(self, supplier_id):
        self.get_supplier_by_id(supplier_id)

        if self.repository.supplier_has_products(supplier_id):
            raise SupplierInUseError(
                "Cannot deactivate a supplier linked to active products."
            )

        return self.repository.deactivate_supplier(supplier_id)
