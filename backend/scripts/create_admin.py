
import os

from backend.app.config.database import connect_to_mongodb
from backend.app.models.user import UserCreate, UserRole
from backend.app.repositories.user_repository import UserRepository
from backend.app.services.user_service import (
    UserService,
    UserAlreadyExistsError
)


def create_first_admin():
    email = os.getenv("BOOTSTRAP_ADMIN_EMAIL")
    password = os.getenv("BOOTSTRAP_ADMIN_PASSWORD")

    if not email or not password:
        raise ValueError(
            "Bootstrap Admin credentials are missing from .env"
        )

    client, database = connect_to_mongodb()

    try:
        repository = UserRepository(database)

        existing_admin = repository.collection.find_one({
            "role": "admin"
        })

        if existing_admin:
            print("An Admin account already exists.")
            return

        service = UserService(repository)

        admin_data = UserCreate(
            email=email,
            password=password
        )

        admin_id = service.create_user(
            admin_data,
            role=UserRole.ADMIN
        )

        print("First Admin created successfully!")
        print("Admin ID:", admin_id)

    except UserAlreadyExistsError:
        print("This email is already registered.")

    finally:
        client.close()


if __name__ == "__main__":
    create_first_admin()
