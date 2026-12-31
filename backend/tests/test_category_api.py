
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
            email="admin_categories@test.com",
            password="AdminPassword123"
        ),
        role=UserRole.ADMIN
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "admin_categories@test.com",
            "password": "AdminPassword123"
        }
    )

    return {
        "Authorization": f"Bearer {response.json()['access_token']}"
    }


def test_admin_can_create_category(client, admin_headers):
    response = client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "Groceries"}
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Groceries"


def test_duplicate_category_is_rejected(client, admin_headers):
    first = client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "Groceries"}
    )

    second = client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "groceries"}
    )

    assert first.status_code == 201
    assert second.status_code == 409


def test_admin_can_list_categories(client, admin_headers):
    client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "Groceries"}
    )

    response = client.get(
        "/api/categories",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_admin_can_update_category(client, admin_headers):
    created = client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "Groceries"}
    )

    category_id = created.json()["id"]

    response = client.patch(
        f"/api/categories/{category_id}",
        headers=admin_headers,
        json={"name": "Food"}
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Food"


def test_admin_can_delete_unused_category(client, admin_headers):
    created = client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "Temporary"}
    )

    category_id = created.json()["id"]

    response = client.delete(
        f"/api/categories/{category_id}",
        headers=admin_headers
    )

    assert response.status_code == 200


def test_category_with_products_cannot_be_deleted(
    client, admin_headers
):
    category = client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "Electronics"}
    )

    category_id = category.json()["id"]

    product = client.post(
        "/api/products",
        headers=admin_headers,
        json={
            "name": "Keyboard",
            "category_id": category_id,
            "sku": "KEY-001",
            "cost_price": 400,
            "selling_price": 600,
            "quantity": 10,
            "reorder_level": 2
        }
    )

    assert product.status_code == 201

    response = client.delete(
        f"/api/categories/{category_id}",
        headers=admin_headers
    )

    assert response.status_code == 409


def test_cashier_cannot_create_category(client, admin_headers):
    service = UserService(
        UserRepository(client.app.state.database)
    )

    service.create_user(
        UserCreate(
            email="cashier_categories@test.com",
            password="CashierPassword123"
        ),
        role=UserRole.CASHIER
    )

    login = client.post(
        "/api/auth/login",
        json={
            "email": "cashier_categories@test.com",
            "password": "CashierPassword123"
        }
    )

    cashier_headers = {
        "Authorization": f"Bearer {login.json()['access_token']}"
    }

    response = client.post(
        "/api/categories",
        headers=cashier_headers,
        json={"name": "Groceries"}
    )

    assert response.status_code == 403
