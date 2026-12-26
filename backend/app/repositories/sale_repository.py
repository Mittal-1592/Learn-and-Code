
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from bson import ObjectId
from pymongo import ReturnDocument
from pymongo.database import Database


class ProductUnavailableError(Exception):
    pass


class InsufficientStockError(Exception):
    pass


class SaleRepository:

    def __init__(self, database: Database, client):
        self.client = client
        self.products = database["products"]
        self.sales = database["sales"]
        self.counters = database["counters"]
        self.users = database["users"]

    def create_sale(
        self,
        items: list,
        payment_method: str,
        cashier_id: ObjectId
    ):

        def transaction_operation(session):

            created_at = datetime.now(timezone.utc)
            date_key = created_at.strftime("%Y%m%d")

            cashier = self.users.find_one(
                {
                    "_id": cashier_id,
                    "is_active": True
                },
                session=session
            )

            if not cashier:
                raise ValueError("Cashier not found or inactive.")

            counter = self.counters.find_one_and_update(
                {"_id": f"invoice_{date_key}"},
                {"$inc": {"sequence": 1}},
                upsert=True,
                return_document=ReturnDocument.AFTER,
                session=session
            )

            invoice_number = (
                f"INV-{date_key}-{counter['sequence']:06d}"
            )

            sale_items = []
            subtotal = Decimal("0.00")

            for item in items:

                product_id = ObjectId(item["product_id"])
                quantity = item["quantity"]

                product = self.products.find_one(
                    {
                        "_id": product_id,
                        "is_active": True
                    },
                    session=session
                )

                if not product:
                    raise ProductUnavailableError(
                        f"Product not found or inactive: {item['product_id']}"
                    )

                if product["quantity"] < quantity:
                    raise InsufficientStockError(
                        f"Insufficient stock for {product['name']}. "
                        f"Available: {product['quantity']}"
                    )

                stock_result = self.products.update_one(
                    {
                        "_id": product_id,
                        "is_active": True,
                        "quantity": {"$gte": quantity}
                    },
                    {
                        "$inc": {"quantity": -quantity},
                        "$set": {"updated_at": created_at}
                    },
                    session=session
                )

                if stock_result.modified_count == 0:
                    raise InsufficientStockError(
                        f"Insufficient stock for {product['name']}."
                    )

                selling_price = Decimal(
                    str(product["selling_price"])
                ).quantize(
                    Decimal("0.01"),
                    rounding=ROUND_HALF_UP
                )

                line_total = (
                    selling_price * quantity
                ).quantize(
                    Decimal("0.01"),
                    rounding=ROUND_HALF_UP
                )

                subtotal += line_total

                sale_items.append({
                    "product_id": product_id,
                    "product_name": product["name"],
                    "sku": product["sku"],
                    "selling_price": float(selling_price),
                    "quantity": quantity,
                    "line_total": float(line_total)
                })

            subtotal = subtotal.quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP
            )

            sale_data = {
                "invoice_number": invoice_number,
                "cashier_id": cashier_id,
                "cashier_email": cashier["email"],
                "items": sale_items,
                "subtotal": float(subtotal),
                "total": float(subtotal),
                "payment_method": payment_method,
                "created_at": created_at
            }

            result = self.sales.insert_one(
                sale_data,
                session=session
            )

            sale_data["_id"] = result.inserted_id

            return sale_data

        with self.client.start_session() as session:
            return session.with_transaction(
                transaction_operation
            )

    def get_sales_history(self, limit: int = 50, skip: int = 0):
        return list(
            self.sales.find()
            .sort("created_at", -1)
            .skip(skip)
            .limit(limit)
        )
