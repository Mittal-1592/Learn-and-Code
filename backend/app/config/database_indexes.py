def create_database_indexes(database):
    database.users.create_index(
        [("email", 1)],
        unique=True,
        name="unique_user_email"
    )

    database.categories.create_index(
        [("normalized_name", 1)],
        unique=True,
        name="unique_category_name"
    )

    database.products.create_index(
        [("sku", 1)],
        unique=True,
        name="unique_product_sku"
    )

    database.products.create_index(
        [("category_id", 1), ("is_active", 1)],
        name="products_by_category"
    )

    database.products.create_index(
        [("name", 1)],
        name="products_by_name"
    )

    database.products.create_index(
        [("quantity", 1), ("reorder_level", 1)],
        name="products_stock_levels"
    )

    database.stock_adjustments.create_index(
        [("product_id", 1), ("created_at", -1)],
        name="stock_adjustments_by_product"
    )

    database.suppliers.create_index(
        [("normalized_name", 1)],
        unique=True,
        name="unique_supplier_name"
    )

    database.suppliers.create_index(
        [("normalized_email", 1)],
        unique=True,
        partialFilterExpression={
            "normalized_email": {"$type": "string"}
        },
        name="unique_supplier_email"
    )

    database.sales.create_index(
        [("invoice_number", 1)],
        unique=True,
        name="unique_invoice_number"
    )

    database.sales.create_index(
        [("created_at", -1)],
        name="sales_by_date"
    )

    database.sales.create_index(
        [("cashier_id", 1), ("created_at", -1)],
        name="sales_by_cashier"
    )

    print("Database indexes created successfully!")