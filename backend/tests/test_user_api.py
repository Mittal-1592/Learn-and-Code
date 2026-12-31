
import pytest

from backend.app.models.user import UserCreate, UserRole
from backend.app.repositories.user_repository import UserRepository
from backend.app.services.user_service import UserService


@pytest.fixture
def admin_token(client):
    """Create a test Admin and return its JWT token."""

    service = UserService(
        UserRepository(client.app.state.database)
    )

    service.create_user(
        UserCreate(
            email="admin@test.com",
            password="AdminPassword123"
        ),
        role=UserRole.ADMIN
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "admin@test.com",
            "password": "AdminPassword123"
        }
    )

    assert response.status_code == 200

    return response.json()["access_token"]


@pytest.fixture
def admin_headers(admin_token):
    return {
        "Authorization": f"Bearer {admin_token}"
    }


@pytest.fixture
def create_cashier(client, admin_headers):
    """Return a helper that creates Cashier accounts through the API."""

    def _create(email="cashier@test.com"):
        return client.post(
            "/api/users",
            headers=admin_headers,
            json={
                "email": email,
                "password": "CashierPassword123"
            }
        )

    return _create


def test_admin_can_create_cashier(create_cashier):

    response = create_cashier()

    assert response.status_code == 201
    assert response.json()["email"] == "cashier@test.com"
    assert response.json()["role"] == "cashier"
    assert response.json()["is_active"] is True

    assert "password_hash" not in response.json()


def test_duplicate_email_is_rejected(create_cashier):

    first_response = create_cashier()
    second_response = create_cashier()

    assert first_response.status_code == 201
    assert second_response.status_code == 409


def test_admin_can_get_all_users(client, admin_headers, create_cashier):

    create_cashier()

    response = client.get(
        "/api/users",
        headers=admin_headers
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) == 2
    assert all("password_hash" not in user for user in users)


def test_admin_can_get_user_by_id(
    client,
    admin_headers,
    create_cashier
):

    create_response = create_cashier()
    user_id = create_response.json()["id"]

    response = client.get(
        f"/api/users/{user_id}",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json()["email"] == "cashier@test.com"
    assert "password_hash" not in response.json()


def test_invalid_user_id_is_rejected(client, admin_headers):

    response = client.get(
        "/api/users/invalid-id",
        headers=admin_headers
    )

    assert response.status_code == 400


def test_cashier_cannot_access_user_management(
    client,
    admin_headers,
    create_cashier
):

    create_response = create_cashier()
    assert create_response.status_code == 201

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "cashier@test.com",
            "password": "CashierPassword123"
        }
    )

    assert login_response.status_code == 200

    cashier_token = login_response.json()["access_token"]

    response = client.get(
        "/api/users",
        headers={
            "Authorization": f"Bearer {cashier_token}"
        }
    )

    assert response.status_code == 403


def test_deactivated_cashier_cannot_use_old_token(
    client,
    admin_headers,
    create_cashier
):

    create_response = create_cashier()
    assert create_response.status_code == 201

    user_id = create_response.json()["id"]

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "cashier@test.com",
            "password": "CashierPassword123"
        }
    )

    assert login_response.status_code == 200

    cashier_token = login_response.json()["access_token"]

    deactivate_response = client.patch(
        f"/api/users/{user_id}/deactivate",
        headers=admin_headers
    )

    assert deactivate_response.status_code == 200

    profile_response = client.get(
        "/api/auth/me",
        headers={
            "Authorization": f"Bearer {cashier_token}"
        }
    )

    assert profile_response.status_code == 403
    assert profile_response.json()["detail"] == "Your account is inactive"

def test_admin_cannot_deactivate_own_account(
    client,
    admin_headers,
    admin_token
):
    response = client.get(
        "/api/auth/me",
        headers=admin_headers
    )

    admin_id = response.json()["id"]

    deactivate_response = client.patch(
        f"/api/users/{admin_id}/deactivate",
        headers=admin_headers
    )

    assert deactivate_response.status_code == 400
    assert deactivate_response.json()["detail"] == (
        "You cannot deactivate your own account."
    )


def test_admin_cannot_deactivate_another_admin(
    client,
    admin_headers
):
    service = UserService(
        UserRepository(client.app.state.database)
    )

    second_admin_id = service.create_user(
        UserCreate(
            email="secondadmin@test.com",
            password="AdminPassword123"
        ),
        role=UserRole.ADMIN
    )

    deactivate_response = client.patch(
        f"/api/users/{second_admin_id}/deactivate",
        headers=admin_headers
    )

    assert deactivate_response.status_code == 403
    assert deactivate_response.json()["detail"] == (
        "Admin accounts cannot be deactivated."
    )


def test_admin_can_activate_deactivated_cashier(
    client,
    admin_headers,
    create_cashier
):
    create_response = create_cashier()
    assert create_response.status_code == 201

    user_id = create_response.json()["id"]

    # First deactivate the cashier.
    deactivate_response = client.patch(
        f"/api/users/{user_id}/deactivate",
        headers=admin_headers
    )

    assert deactivate_response.status_code == 200

    # Now activate the same cashier.
    activate_response = client.patch(
        f"/api/users/{user_id}/activate",
        headers=admin_headers
    )

    assert activate_response.status_code == 200

    # Verify the updated account status.
    user_response = client.get(
        f"/api/users/{user_id}",
        headers=admin_headers
    )

    assert user_response.status_code == 200
    assert user_response.json()["is_active"] is True


def test_admin_can_activate_already_active_cashier(
    client,
    admin_headers,
    create_cashier
):
    create_response = create_cashier()
    user_id = create_response.json()["id"]

    activate_response = client.patch(
        f"/api/users/{user_id}/activate",
        headers=admin_headers
    )

    assert activate_response.status_code == 200


def test_admin_cannot_activate_another_admin(
    client,
    admin_headers
):
    service = UserService(
        UserRepository(client.app.state.database)
    )

    second_admin_id = service.create_user(
        UserCreate(
            email="secondadmin@test.com",
            password="AdminPassword123"
        ),
        role=UserRole.ADMIN
    )

    activate_response = client.patch(
        f"/api/users/{second_admin_id}/activate",
        headers=admin_headers
    )

    assert activate_response.status_code == 403


def test_activate_nonexistent_user_returns_404(
    client,
    admin_headers
):
    activate_response = client.patch(
        "/api/users/507f1f77bcf86cd799439011/activate",
        headers=admin_headers
    )

    assert activate_response.status_code == 404


def test_cashier_cannot_activate_another_user(
    client,
    admin_headers,
    create_cashier
):
    create_response = create_cashier()
    assert create_response.status_code == 201

    user_id = create_response.json()["id"]

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "cashier@test.com",
            "password": "CashierPassword123"
        }
    )

    assert login_response.status_code == 200

    cashier_token = login_response.json()["access_token"]

    activate_response = client.patch(
        f"/api/users/{user_id}/activate",
        headers={
            "Authorization": f"Bearer {cashier_token}"
        }
    )

    assert activate_response.status_code == 403
