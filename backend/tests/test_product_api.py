
import pytest

from backend.app.models.user import UserCreate, UserRole
from backend.app.repositories.user_repository import UserRepository
from backend.app.services.user_service import UserService


@pytest.fixture
def admin_headers(client):
    service = UserService(
        UserRepository(client.app.state.database)
    )

    service.create_user(
        UserCreate(
            email="admin_products@test.com",
            password="AdminPassword123"
        ),
        role=UserRole.ADMIN
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "admin_products@test.com",
            "password": "AdminPassword123"
        }
    )

    token = response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def category_id(client, admin_headers):
    response = client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "Electronics"}
    )

    assert response.status_code == 201

    return response.json()["id"]


@pytest.fixture
def product_payload(category_id):
    return {
        "name": "Wireless Mouse",
        "category_id": category_id,
        "sku": "MOUSE-001",
        "cost_price": 300,
        "selling_price": 500,
        "quantity": 20,
        "reorder_level": 5
    }


def test_admin_can_create_product(
    client, admin_headers, product_payload
):
    response = client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Wireless Mouse"
    assert response.json()["sku"] == "MOUSE-001"
    assert response.json()["cost_price"] == 300


def test_duplicate_product_sku_is_rejected(
    client, admin_headers, product_payload
):
    first = client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    second = client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    assert first.status_code == 201
    assert second.status_code == 409


def test_product_with_invalid_category_is_rejected(
    client, admin_headers, product_payload
):
    product_payload["category_id"] = "000000000000000000000000"

    response = client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    assert response.status_code == 400


def test_negative_product_price_is_rejected(
    client, admin_headers, product_payload
):
    product_payload["selling_price"] = -100

    response = client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    assert response.status_code == 422


def test_admin_can_list_products(
    client, admin_headers, product_payload
):
    client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    response = client.get(
        "/api/products",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_product_search_by_name(
    client, admin_headers, product_payload
):
    client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    response = client.get(
        "/api/products?search=Wireless",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_admin_can_update_product(
    client, admin_headers, product_payload
):
    created = client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    product_id = created.json()["id"]

    response = client.patch(
        f"/api/products/{product_id}",
        headers=admin_headers,
        json={"selling_price": 600}
    )

    assert response.status_code == 200
    assert response.json()["selling_price"] == 600


def test_admin_can_adjust_stock(
    client, admin_headers, product_payload
):
    created = client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    product_id = created.json()["id"]

    response = client.post(
        f"/api/products/{product_id}/stock-adjustments",
        headers=admin_headers,
        json={
            "change": 5,
            "reason": "New stock received"
        }
    )

    assert response.status_code == 200
    assert response.json()["quantity"] == 25


def test_stock_cannot_become_negative(
    client, admin_headers, product_payload
):
    created = client.post(
        "/api/products",
        headers=admin_headers,
        json=product_payload
    )

    product_id = created.json()["id"]

    response = client.post(
        f"/api/products/{product_id}/stock-adjustments",
        headers=admin_headers,
        json={
            "change": -25,
            "reason": "Damaged stock"
        }
    )

    assert response.status_code == 409


def test_cashier_cannot_create_product(
    client, admin_headers, product_payload
):
    service = UserService(
        UserRepository(client.app.state.database)
    )

    service.create_user(
        UserCreate(
            email="cashier_products@test.com",
            password="CashierPassword123"
        ),
        role=UserRole.CASHIER
    )

    login = client.post(
        "/api/auth/login",
        json={
            "email": "cashier_products@test.com",
            "password": "CashierPassword123"
        }
    )

    cashier_headers = {
        "Authorization": f"Bearer {login.json()['access_token']}"
    }

    response = client.post(
        "/api/products",
        headers=cashier_headers,
        json=product_payload
    )

    assert response.status_code == 403


def test_product_rejects_nonexistent_supplier(
    client, admin_headers, category_id
):
    response = client.post(
        "/api/products",
        headers=admin_headers,
        json={
            "name": "Wireless Mouse",
            "category_id": category_id,
            "supplier_id": "507f1f77bcf86cd799439011",
            "sku": "MOUSE-INVALID-SUP",
            "cost_price": 300,
            "selling_price": 500,
            "quantity": 20,
            "reorder_level": 5
        }
    )

    assert response.status_code == 400


def test_product_rejects_inactive_supplier(
    client, admin_headers, category_id
):
    supplier_response = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json={
            "name": "Inactive Supplier",
            "phone": "9876543210"
        }
    )

    assert supplier_response.status_code == 201

    supplier_id = supplier_response.json()["id"]

    deactivate_response = client.delete(
        f"/api/suppliers/{supplier_id}",
        headers=admin_headers
    )

    assert deactivate_response.status_code == 200

    response = client.post(
        "/api/products",
        headers=admin_headers,
        json={
            "name": "Wireless Mouse",
            "category_id": category_id,
            "supplier_id": supplier_id,
            "sku": "MOUSE-INACTIVE-SUP",
            "cost_price": 300,
            "selling_price": 500,
            "quantity": 20,
            "reorder_level": 5
        }
    )

    assert response.status_code == 400

def test_product_can_be_created_with_active_supplier(
    client, admin_headers, category_id
):
    supplier_response = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json={
            "name": "Active Supplier",
            "phone": "9876543210"
        }
    )

    assert supplier_response.status_code == 201

    supplier_id = supplier_response.json()["id"]

    response = client.post(
        "/api/products",
        headers=admin_headers,
        json={
            "name": "Wireless Keyboard",
            "category_id": category_id,
            "supplier_id": supplier_id,
            "sku": "KEYBOARD-001",
            "cost_price": 500,
            "selling_price": 800,
            "quantity": 15,
            "reorder_level": 5
        }
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Wireless Keyboard"
    assert response.json()["supplier_id"] == supplier_id