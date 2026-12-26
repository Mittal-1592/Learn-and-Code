
import pytest
from bson import ObjectId


def create_test_product(
    database,
    name,
    quantity,
    reorder_level
):
    category_id = ObjectId()
    category_name = f"{name} Category"

    database.categories.insert_one({
        "_id": category_id,
        "name": category_name,
        "normalized_name": category_name.casefold(),
        "created_at": None,
        "updated_at": None
    })

    product = {
        "name": name,
        "category_id": category_id,
        "sku": f"{name.upper().replace(' ', '-')}-001",
        "cost_price": 100,
        "selling_price": 200,
        "quantity": quantity,
        "reorder_level": reorder_level,
        "is_active": True
    }

    result = database.products.insert_one(product)

    return str(result.inserted_id)


def create_test_sale(
    database,
    product_id,
    product_name,
    sku,
    quantity,
    total
):
    database.sales.insert_one({
        "invoice_number": f"INV-TEST-{ObjectId()}",
        "cashier_id": ObjectId(),
        "cashier_email": "cashier@test.com",
        "items": [
            {
                "product_id": ObjectId(product_id),
                "product_name": product_name,
                "sku": sku,
                "selling_price": total / quantity,
                "quantity": quantity,
                "line_total": total
            }
        ],
        "subtotal": total,
        "total": total,
        "payment_method": "cash",
        "created_at": None
    })


def test_admin_can_access_dashboard(
    client,
    admin_headers
):
    response = client.get(
        "/api/dashboard/overview",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert "summary" in response.json()
    assert "sales" in response.json()


def test_cashier_can_access_dashboard(
    client,
    cashier_headers
):
    response = client.get(
        "/api/dashboard/overview",
        headers=cashier_headers
    )

    assert response.status_code == 200


def test_dashboard_requires_authentication(client):
    response = client.get("/api/dashboard/overview")

    assert response.status_code == 401


def test_dashboard_summary_counts_active_products(
    client,
    admin_headers
):
    database = client.app.state.database

    create_test_product(
        database,
        "Normal Product",
        quantity=20,
        reorder_level=5
    )

    create_test_product(
        database,
        "Low Stock Product",
        quantity=3,
        reorder_level=5
    )

    create_test_product(
        database,
        "Out Of Stock Product",
        quantity=0,
        reorder_level=5
    )

    database.products.insert_one({
        "name": "Inactive Product",
        "sku": "INACTIVE-001",
        "quantity": 0,
        "reorder_level": 5,
        "is_active": False
    })

    response = client.get(
        "/api/dashboard/overview",
        headers=admin_headers
    )

    assert response.status_code == 200

    summary = response.json()["summary"]

    assert summary["total_products"] == 3
    assert summary["low_stock_products"] == 2
    assert summary["out_of_stock_products"] == 1


def test_dashboard_calculates_sales_and_top_products(
    client,
    admin_headers
):
    database = client.app.state.database

    product_id = create_test_product(
        database,
        "Test Keyboard",
        quantity=20,
        reorder_level=5
    )

    create_test_sale(
        database,
        product_id,
        "Test Keyboard",
        "TEST-KEYBOARD-001",
        3,
        600
    )

    create_test_sale(
        database,
        product_id,
        "Test Keyboard",
        "TEST-KEYBOARD-001",
        2,
        400
    )

    response = client.get(
        "/api/dashboard/overview",
        headers=admin_headers
    )

    assert response.status_code == 200

    data = response.json()

    assert data["summary"]["total_sales"] == 1000
    assert data["summary"]["total_orders"] == 2

    assert len(data["top_products"]) == 1

    top_product = data["top_products"][0]

    assert top_product["product_name"] == "Test Keyboard"
    assert top_product["quantity_sold"] == 5
    assert top_product["revenue"] == 1000
