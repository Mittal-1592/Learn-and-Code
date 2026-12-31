
import os
import pytest
from fastapi.testclient import TestClient

from backend.app.main import app


@pytest.fixture
def client(monkeypatch):
    test_database_name = os.getenv("TEST_DATABASE_NAME")
    actual_database_name = os.getenv("DATABASE_NAME")

    if not test_database_name:
        pytest.fail("TEST_DATABASE_NAME is missing from .env")

    if test_database_name == actual_database_name:
        pytest.fail("Tests cannot use the actual application database")

    monkeypatch.setenv("DATABASE_NAME", test_database_name)

    with TestClient(app) as test_client:
        database = test_client.app.state.database

        for collection_name in [
            "users",
            "products",
            "categories",
            "suppliers",
            "stock_adjustments",
            "sales",
            "counters",
        ]:
            database[collection_name].delete_many({})

        yield test_client

        for collection_name in [
            "users",
            "products",
            "categories",
            "suppliers",
            "stock_adjustments",
            "sales",
            "counters",
        ]:
            database[collection_name].delete_many({})


@pytest.fixture
def admin_headers(client):
    from backend.app.models.user import UserCreate, UserRole
    from backend.app.repositories.user_repository import UserRepository
    from backend.app.services.user_service import UserService

    service = UserService(
        UserRepository(client.app.state.database)
    )

    service.create_user(
        UserCreate(
            email="admin_dashboard@test.com",
            password="AdminPassword123"
        ),
        role=UserRole.ADMIN
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "admin_dashboard@test.com",
            "password": "AdminPassword123"
        }
    )

    assert response.status_code == 200

    token = response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def cashier_headers(client):
    from backend.app.models.user import UserCreate, UserRole
    from backend.app.repositories.user_repository import UserRepository
    from backend.app.services.user_service import UserService

    service = UserService(
        UserRepository(client.app.state.database)
    )

    service.create_user(
        UserCreate(
            email="cashier_dashboard@test.com",
            password="CashierPassword123"
        ),
        role=UserRole.CASHIER
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "cashier_dashboard@test.com",
            "password": "CashierPassword123"
        }
    )

    assert response.status_code == 200

    token = response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}
