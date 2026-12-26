
from bson import ObjectId
from bson.errors import InvalidId

from backend.app.repositories.sale_repository import (
    SaleRepository,
    ProductUnavailableError,
    InsufficientStockError
)


class InvalidSaleDataError(Exception):
    pass


class SaleService:

    def __init__(self, repository: SaleRepository):
        self.repository = repository

    def create_sale(
        self,
        sale_data: dict,
        cashier_id: ObjectId
    ):
        items = sale_data["items"]

        for item in items:
            try:
                ObjectId(item["product_id"])
            except (InvalidId, TypeError):
                raise InvalidSaleDataError(
                    f"Invalid product ID: {item['product_id']}"
                )

            if item["quantity"] <= 0:
                raise InvalidSaleDataError(
                    "Product quantity must be greater than zero."
                )

        if not items:
            raise InvalidSaleDataError(
                "A sale must contain at least one product."
            )

        try:
            return self.repository.create_sale(
                items=items,
                payment_method=sale_data["payment_method"],
                cashier_id=cashier_id
            )

        except (ProductUnavailableError, InsufficientStockError):
            raise

    def get_sales_history(self, limit: int = 50, skip: int = 0):
        return self.repository.get_sales_history(
            limit=limit,
            skip=skip
        )