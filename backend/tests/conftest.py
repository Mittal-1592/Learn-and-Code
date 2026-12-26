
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
