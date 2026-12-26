
from backend.app.config.database import connect_to_mongodb
from backend.app.models.user import UserCreate, UserRole
from backend.app.repositories.user_repository import UserRepository
from backend.app.services.user_service import UserService


def test_user_creation():
    client, database = connect_to_mongodb()

    try:
        repository = UserRepository(database)
        service = UserService(repository)

        test_user = UserCreate(
            email="phase2test@example.com",
            password="TestPassword123",
            role=UserRole.CASHIER
        )

        user_id = service.create_user(test_user)

        print("Created user ID:", user_id)

        saved_user = repository.get_user_by_email(
            "phase2test@example.com"
        )

        assert saved_user is not None
        assert saved_user["email"] == "phase2test@example.com"
        assert saved_user["password_hash"] != "TestPassword123"
        assert saved_user["role"] == "cashier"

        print("User creation test passed!")

    finally:
        client.close()


if __name__ == "__main__":
    test_user_creation()
