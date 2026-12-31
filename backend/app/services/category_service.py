
from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from backend.app.repositories.category_repository import CategoryRepository


class CategoryAlreadyExistsError(Exception):
    pass


class CategoryNotFoundError(Exception):
    pass


class CategoryInUseError(Exception):
    pass


class CategoryService:

    def __init__(self, repository: CategoryRepository):
        self.repository = repository

    def create_category(self, name: str) -> str:
        normalized_name = name.strip().casefold()

        if self.repository.get_category_by_name(normalized_name):
            raise CategoryAlreadyExistsError(
                "A category with this name already exists."
            )

        category_data = {
            "name": name.strip(),
            "normalized_name": normalized_name
        }

        try:
            return self.repository.create_category(category_data)
        except DuplicateKeyError:
            raise CategoryAlreadyExistsError(
                "A category with this name already exists."
            )

    def get_all_categories(self):
        return self.repository.get_all_categories()

    def get_category_by_id(self, category_id: ObjectId):
        category = self.repository.get_category_by_id(category_id)

        if not category:
            raise CategoryNotFoundError("Category not found.")

        return category

    def update_category(self, category_id: ObjectId, name: str):
        self.get_category_by_id(category_id)

        normalized_name = name.strip().casefold()
        existing = self.repository.get_category_by_name(normalized_name)

        if existing and existing["_id"] != category_id:
            raise CategoryAlreadyExistsError(
                "A category with this name already exists."
            )

        try:
            self.repository.update_category(
                category_id,
                {
                    "name": name.strip(),
                    "normalized_name": normalized_name
                }
            )
        except DuplicateKeyError:
            raise CategoryAlreadyExistsError(
                "A category with this name already exists."
            )

        return self.get_category_by_id(category_id)

    def delete_category(self, category_id: ObjectId):
        self.get_category_by_id(category_id)

        if self.repository.category_has_products(category_id):
            raise CategoryInUseError(
                "Cannot delete a category that has active products."
            )

        return self.repository.delete_category(category_id)
