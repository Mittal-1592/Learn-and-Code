import pytest
from bson import ObjectId

from backend.app.models.user import UserCreate, UserRole
from backend.app.repositories.user_repository import UserRepository
from backend.app.services.user_service import UserService


# --------------------------------------------------
# Fixtures
# --------------------------------------------------

@pytest.fixture
def admin_headers(client):
    service = UserService(
        UserRepository(client.app.state.database)
    )

    service.create_user(
        UserCreate(
            email="admin_sales@test.com",
            password="AdminPassword123"
        ),
        role=UserRole.ADMIN
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "admin_sales@test.com",
            "password": "AdminPassword123"
        }
    )

    token = response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def cashier_headers(client):
    service = UserService(
        UserRepository(client.app.state.database)
    )

    service.create_user(
        UserCreate(
            email="cashier_sales@test.com",
            password="CashierPassword123"
        ),
        role=UserRole.CASHIER
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "cashier_sales@test.com",
            "password": "CashierPassword123"
        }
    )

    token = response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def product_id(client, admin_headers):
    category_response = client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "Sales Electronics"}
    )

    assert category_response.status_code == 201

    product_response = client.post(
        "/api/products",
        headers=admin_headers,
        json={
            "name": "Sales Mouse",
            "category_id": category_response.json()["id"],
            "sku": "SALES-MOUSE-001",
            "cost_price": 300,
            "selling_price": 500,
            "quantity": 20,
            "reorder_level": 5
        }
    )

    assert product_response.status_code == 201

    return product_response.json()["id"]


# --------------------------------------------------
# 1. Successful Sale
# --------------------------------------------------

def test_admin_can_create_sale_and_stock_is_reduced(
    client,
    admin_headers,
    product_id
):
    response = client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 2
                }
            ],
            "payment_method": "cash"
        }
    )

    assert response.status_code == 201

    sale = response.json()

    assert sale["invoice_number"].startswith("INV-")
    assert sale["payment_method"] == "cash"

    assert sale["subtotal"] == 1000
    assert sale["total"] == 1000

    assert len(sale["items"]) == 1
    assert sale["items"][0]["product_name"] == "Sales Mouse"
    assert sale["items"][0]["selling_price"] == 500
    assert sale["items"][0]["quantity"] == 2
    assert sale["items"][0]["line_total"] == 1000

    product = client.app.state.database.products.find_one(
        {"_id": ObjectId(product_id)}
    )

    assert product["quantity"] == 18


# --------------------------------------------------
# 2. Insufficient Stock
# --------------------------------------------------

def test_sale_is_rejected_when_stock_is_insufficient(
    client,
    admin_headers,
    product_id
):
    response = client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 21
                }
            ],
            "payment_method": "cash"
        }
    )

    assert response.status_code == 409

    product = client.app.state.database.products.find_one(
        {"_id": ObjectId(product_id)}
    )

    assert product["quantity"] == 20

    assert client.app.state.database.sales.count_documents({}) == 0


# --------------------------------------------------
# 3. Inactive Product
# --------------------------------------------------


def test_inactive_product_cannot_be_sold(
    client,
    admin_headers,
    product_id
):
    # Deactivate the product using DELETE endpoint
    update_response = client.delete(
        f"/api/products/{product_id}",
        headers=admin_headers
    )

    assert update_response.status_code == 200

    # Verify product is actually inactive in database
    product = client.app.state.database.products.find_one(
        {"_id": ObjectId(product_id)}
    )

    assert product["is_active"] is False

    # Try creating a sale with the inactive product
    response = client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 1
                }
            ],
            "payment_method": "cash"
        }
    )

    assert response.status_code == 404

    # Verify no sale was created
    assert client.app.state.database.sales.count_documents({}) == 0

# --------------------------------------------------
# 4. Cashier Can Create Sale
# --------------------------------------------------

def test_cashier_can_create_sale(
    client,
    cashier_headers,
    product_id
):
    response = client.post(
        "/api/sales",
        headers=cashier_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 1
                }
            ],
            "payment_method": "upi"
        }
    )

    assert response.status_code == 201
    assert response.json()["payment_method"] == "upi"
    assert response.json()["total"] == 500


# --------------------------------------------------
# 5. Supported Payment Methods
# --------------------------------------------------

@pytest.mark.parametrize(
    "payment_method",
    ["cash", "upi", "card"]
)
def test_sale_accepts_supported_payment_methods(
    client,
    admin_headers,
    product_id,
    payment_method
):
    response = client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 1
                }
            ],
            "payment_method": payment_method
        }
    )

    assert response.status_code == 201
    assert response.json()["payment_method"] == payment_method


# --------------------------------------------------
# 6. Invalid Payment Method
# --------------------------------------------------

def test_invalid_payment_method_is_rejected(
    client,
    admin_headers,
    product_id
):
    response = client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 1
                }
            ],
            "payment_method": "bitcoin"
        }
    )

    assert response.status_code == 422


# --------------------------------------------------
# 7. Zero Quantity Is Rejected
# --------------------------------------------------

def test_zero_quantity_is_rejected(
    client,
    admin_headers,
    product_id
):
    response = client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 0
                }
            ],
            "payment_method": "cash"
        }
    )

    assert response.status_code == 422


# --------------------------------------------------
# 8. Invalid Product ID
# --------------------------------------------------

def test_invalid_product_id_is_rejected(
    client,
    admin_headers
):
    response = client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": "invalid-id",
                    "quantity": 1
                }
            ],
            "payment_method": "cash"
        }
    )

    assert response.status_code == 400


# --------------------------------------------------
# 9. Non-existent Product
# --------------------------------------------------

def test_nonexistent_product_cannot_be_sold(
    client,
    admin_headers
):
    response = client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": str(ObjectId()),
                    "quantity": 1
                }
            ],
            "payment_method": "cash"
        }
    )

    assert response.status_code == 404


# --------------------------------------------------
# 10. Unique Invoice Numbers
# --------------------------------------------------

def test_each_sale_gets_unique_invoice_number(
    client,
    admin_headers,
    product_id
):
    payload = {
        "items": [
            {
                "product_id": product_id,
                "quantity": 1
            }
        ],
        "payment_method": "cash"
    }

    first_response = client.post(
        "/api/sales",
        headers=admin_headers,
        json=payload
    )

    second_response = client.post(
        "/api/sales",
        headers=admin_headers,
        json=payload
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 201

    first_invoice = first_response.json()["invoice_number"]
    second_invoice = second_response.json()["invoice_number"]

    assert first_invoice != second_invoice


# --------------------------------------------------
# 11. Sales History
# --------------------------------------------------

def test_admin_can_view_sales_history(
    client,
    admin_headers,
    product_id
):
    client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 1
                }
            ],
            "payment_method": "cash"
        }
    )

    response = client.get(
        "/api/sales",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["total"] == 500


# --------------------------------------------------
# 12. Cashier Can View Sales History
# --------------------------------------------------

def test_cashier_can_view_sales_history(
    client,
    admin_headers,
    cashier_headers,
    product_id
):
    client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 1
                }
            ],
            "payment_method": "cash"
        }
    )

    response = client.get(
        "/api/sales",
        headers=cashier_headers
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


# --------------------------------------------------
# 13. Historical Product Snapshot
# --------------------------------------------------

def test_sale_keeps_original_product_details(
    client,
    admin_headers,
    product_id
):
    sale_response = client.post(
        "/api/sales",
        headers=admin_headers,
        json={
            "items": [
                {
                    "product_id": product_id,
                    "quantity": 2
                }
            ],
            "payment_method": "cash"
        }
    )

    assert sale_response.status_code == 201

    update_response = client.patch(
        f"/api/products/{product_id}",
        headers=admin_headers,
        json={
            "name": "Updated Mouse",
            "selling_price": 700
        }
    )

    assert update_response.status_code == 200

    history_response = client.get(
        "/api/sales",
        headers=admin_headers
    )

    assert history_response.status_code == 200

    saved_sale = history_response.json()[0]

    assert saved_sale["items"][0]["product_name"] == "Sales Mouse"
    assert saved_sale["items"][0]["selling_price"] == 500
    assert saved_sale["items"][0]["line_total"] == 1000
    assert saved_sale["total"] == 1000