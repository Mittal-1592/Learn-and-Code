
from datetime import datetime
from pymongo.database import Database


class DashboardRepository:

    def __init__(self, database: Database):
        self.products = database["products"]
        self.sales = database["sales"]

    def _get_sales_totals(
        self,
        start: datetime = None,
        end: datetime = None
    ) -> dict:

        match_query = {}

        if start is not None or end is not None:
            match_query["created_at"] = {}

            if start is not None:
                match_query["created_at"]["$gte"] = start

            if end is not None:
                match_query["created_at"]["$lt"] = end

        pipeline = []

        if match_query:
            pipeline.append({"$match": match_query})

        pipeline.append({
            "$group": {
                "_id": None,
                "total_sales": {"$sum": "$total"},
                "total_orders": {"$sum": 1}
            }
        })

        result = list(self.sales.aggregate(pipeline))

        if not result:
            return {
                "total_sales": 0.0,
                "total_orders": 0
            }

        return {
            "total_sales": float(result[0]["total_sales"]),
            "total_orders": result[0]["total_orders"]
        }

    def get_product_counts(self) -> dict:

        active_query = {"is_active": True}

        total_products = self.products.count_documents(
            active_query
        )

        low_stock_products = self.products.count_documents({
            "is_active": True,
            "$expr": {
                "$lte": ["$quantity", "$reorder_level"]
            }
        })

        out_of_stock_products = self.products.count_documents({
            "is_active": True,
            "quantity": 0
        })

        return {
            "total_products": total_products,
            "low_stock_products": low_stock_products,
            "out_of_stock_products": out_of_stock_products
        }

    def get_inventory_alerts(self, limit: int = 10) -> list:

        products = list(
            self.products.find(
                {
                    "is_active": True,
                    "$expr": {
                        "$lte": ["$quantity", "$reorder_level"]
                    }
                },
                {
                    "name": 1,
                    "sku": 1,
                    "quantity": 1,
                    "reorder_level": 1
                }
            )
            .sort([
                ("quantity", 1),
                ("name", 1)
            ])
            .limit(limit)
        )

        alerts = []

        for product in products:
            quantity = product["quantity"]

            alerts.append({
                "product_id": str(product["_id"]),
                "product_name": product["name"],
                "sku": product["sku"],
                "quantity": quantity,
                "reorder_level": product["reorder_level"],
                "status": (
                    "out_of_stock"
                    if quantity == 0
                    else "low_stock"
                )
            })

        return alerts

    def get_top_products(self, limit: int = 5) -> list:

        pipeline = [
            {"$unwind": "$items"},
            {
                "$group": {
                    "_id": {
                        "product_id": "$items.product_id",
                        "product_name": "$items.product_name",
                        "sku": "$items.sku"
                    },
                    "quantity_sold": {
                        "$sum": "$items.quantity"
                    },
                    "revenue": {
                        "$sum": "$items.line_total"
                    }
                }
            },
            {"$sort": {"quantity_sold": -1}},
            {"$limit": limit},
            {
                "$project": {
                    "_id": 0,
                    "product_id": "$_id.product_id",
                    "product_name": "$_id.product_name",
                    "sku": "$_id.sku",
                    "quantity_sold": 1,
                    "revenue": 1
                }
            }
        ]

        products = list(self.sales.aggregate(pipeline))

        for product in products:
            product["product_id"] = str(product["product_id"])
            product["revenue"] = float(product["revenue"])

        return products

    def get_recent_sales(self, limit: int = 5) -> list:

        sales = list(
            self.sales.find(
                {},
                {
                    "invoice_number": 1,
                    "cashier_email": 1,
                    "total": 1,
                    "payment_method": 1,
                    "created_at": 1
                }
            )
            .sort("created_at", -1)
            .limit(limit)
        )

        for sale in sales:
            sale["id"] = str(sale.pop("_id"))
            sale["total"] = float(sale["total"])

        return sales
