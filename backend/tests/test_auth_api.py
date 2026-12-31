
import pytest

from backend.app.models.user import UserCreate, UserRole
from backend.app.repositories.user_repository import UserRepository
from backend.app.services.user_service import UserService


@pytest.fixture
def admin_credentials(client):

    database = client.app.state.database

    repository = UserRepository(database)
    service = UserService(repository)

    email = "admin@test.com"
    password = "AdminPassword123"

    admin_data = UserCreate(
        email=email,
        password=password
    )

    service.create_user(
        admin_data,
        role=UserRole.ADMIN
    )

    return {
        "email": email,
        "password": password
    }


def test_admin_login_success(client, admin_credentials):

    response = client.post(
        "/api/auth/login",
        json=admin_credentials
    )

    assert response.status_code == 200

    response_data = response.json()

    assert "access_token" in response_data
    assert response_data["token_type"] == "bearer"


def test_login_with_wrong_password(client, admin_credentials):

    response = client.post(
        "/api/auth/login",
        json={
            "email": admin_credentials["email"],
            "password": "WrongPassword123"
        }
    )

    assert response.status_code == 401


def test_login_with_unknown_email(client):

    response = client.post(
        "/api/auth/login",
        json={
            "email": "unknown@test.com",
            "password": "SomePassword123"
        }
    )

    assert response.status_code == 401


def test_login_with_invalid_email(client):

    response = client.post(
        "/api/auth/login",
        json={
            "email": "invalid-email",
            "password": "SomePassword123"
        }
    )

    assert response.status_code == 422


def test_profile_without_token(client):

    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_profile_with_valid_token(client, admin_credentials):

    login_response = client.post(
        "/api/auth/login",
        json=admin_credentials
    )

    token = login_response.json()["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200
    assert response.json()["email"] == admin_credentials["email"]
    assert response.json()["role"] == "admin"
