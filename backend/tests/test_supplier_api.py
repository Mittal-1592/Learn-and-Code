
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
            email="admin_suppliers@test.com",
            password="AdminPassword123"
        ),
        role=UserRole.ADMIN
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "admin_suppliers@test.com",
            "password": "AdminPassword123"
        }
    )

    return {
        "Authorization": f"Bearer {response.json()['access_token']}"
    }


@pytest.fixture
def cashier_headers(client):
    service = UserService(
        UserRepository(client.app.state.database)
    )

    service.create_user(
        UserCreate(
            email="cashier_suppliers@test.com",
            password="CashierPassword123"
        ),
        role=UserRole.CASHIER
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "cashier_suppliers@test.com",
            "password": "CashierPassword123"
        }
    )

    return {
        "Authorization": f"Bearer {response.json()['access_token']}"
    }


@pytest.fixture
def supplier_payload():
    return {
        "name": "ABC Distributors",
        "contact_person": "Rahul Sharma",
        "phone": "9876543210",
        "email": "abc@example.com",
        "address": "Jaipur, Rajasthan"
    }


def test_admin_can_create_supplier(
    client, admin_headers, supplier_payload
):
    response = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=supplier_payload
    )

    assert response.status_code == 201
    assert response.json()["name"] == "ABC Distributors"
    assert response.json()["phone"] == "9876543210"
    assert response.json()["is_active"] is True


def test_duplicate_supplier_name_is_rejected(
    client, admin_headers, supplier_payload
):
    first = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=supplier_payload
    )

    second_payload = supplier_payload.copy()
    second_payload["name"] = "abc distributors"
    second_payload["email"] = "another@example.com"

    second = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=second_payload
    )

    assert first.status_code == 201
    assert second.status_code == 409


def test_duplicate_supplier_email_is_rejected(
    client, admin_headers, supplier_payload
):
    first = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=supplier_payload
    )

    second_payload = supplier_payload.copy()
    second_payload["name"] = "XYZ Traders"

    second = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=second_payload
    )

    assert first.status_code == 201
    assert second.status_code == 409


def test_admin_can_list_suppliers(
    client, admin_headers, supplier_payload
):
    client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=supplier_payload
    )

    response = client.get(
        "/api/suppliers",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_admin_can_update_supplier(
    client, admin_headers, supplier_payload
):
    created = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=supplier_payload
    )

    supplier_id = created.json()["id"]

    response = client.patch(
        f"/api/suppliers/{supplier_id}",
        headers=admin_headers,
        json={
            "phone": "9999999999",
            "address": "Delhi, India"
        }
    )

    assert response.status_code == 200
    assert response.json()["phone"] == "9999999999"
    assert response.json()["address"] == "Delhi, India"


def test_admin_can_deactivate_supplier(
    client, admin_headers, supplier_payload
):
    created = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=supplier_payload
    )

    supplier_id = created.json()["id"]

    response = client.delete(
        f"/api/suppliers/{supplier_id}",
        headers=admin_headers
    )

    assert response.status_code == 200

    details = client.get(
        f"/api/suppliers/{supplier_id}",
        headers=admin_headers
    )

    assert details.status_code == 404


def test_supplier_with_active_products_cannot_be_deactivated(
    client, admin_headers, supplier_payload
):
    supplier = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=supplier_payload
    )

    supplier_id = supplier.json()["id"]

    category = client.post(
        "/api/categories",
        headers=admin_headers,
        json={"name": "Electronics"}
    )

    product = client.post(
        "/api/products",
        headers=admin_headers,
        json={
            "name": "Wireless Mouse",
            "category_id": category.json()["id"],
            "supplier_id": supplier_id,
            "sku": "SUP-MOUSE-001",
            "cost_price": 300,
            "selling_price": 500,
            "quantity": 20,
            "reorder_level": 5
        }
    )

    assert product.status_code == 201

    response = client.delete(
        f"/api/suppliers/{supplier_id}",
        headers=admin_headers
    )

    assert response.status_code == 409


def test_cashier_cannot_create_supplier(
    client, cashier_headers, supplier_payload
):
    response = client.post(
        "/api/suppliers",
        headers=cashier_headers,
        json=supplier_payload
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_list_suppliers(client):
    response = client.get("/api/suppliers")

    assert response.status_code == 401


def test_invalid_supplier_id_is_rejected(
    client, admin_headers
):
    response = client.get(
        "/api/suppliers/invalid-id",
        headers=admin_headers
    )

    assert response.status_code == 400


@pytest.mark.parametrize(
    "phone",
    [
        "987654321",
        "98765432101",
        "5876543210",
        "98765abc10",
        "abcdefghij",
    ],
)
def test_supplier_rejects_invalid_phone(
    client, admin_headers, supplier_payload, phone
):
    payload = supplier_payload.copy()
    payload["phone"] = phone

    response = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=payload
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "email",
    [
        "testgmail.com",
        "test@",
        "test@gmail",
        "@gmail.com",
        "test gmail@gmail.com",
    ],
)
def test_supplier_rejects_invalid_email(
    client, admin_headers, supplier_payload, email
):
    payload = supplier_payload.copy()
    payload["email"] = email

    response = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=payload
    )

    assert response.status_code == 422


def test_supplier_rejects_invalid_phone_on_update(
    client, admin_headers, supplier_payload
):
    created = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=supplier_payload
    )

    supplier_id = created.json()["id"]

    response = client.patch(
        f"/api/suppliers/{supplier_id}",
        headers=admin_headers,
        json={"phone": "98765432101"}
    )

    assert response.status_code == 422


def test_supplier_rejects_invalid_email_on_update(
    client, admin_headers, supplier_payload
):
    created = client.post(
        "/api/suppliers",
        headers=admin_headers,
        json=supplier_payload
    )

    supplier_id = created.json()["id"]

    response = client.patch(
        f"/api/suppliers/{supplier_id}",
        headers=admin_headers,
        json={"email": "invalid-email"}
    )

    assert response.status_code == 422
