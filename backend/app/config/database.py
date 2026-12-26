
import os
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient

# Load environment variables from the project root
PROJECT_ROOT = Path(__file__).resolve().parents[3]
load_dotenv(PROJECT_ROOT / ".env")


def connect_to_mongodb():
    mongodb_uri = os.getenv("MONGODB_URI")
    database_name = os.getenv("DATABASE_NAME")

    if not mongodb_uri or not database_name:
        raise ValueError("MongoDB environment variables are missing")

    client = MongoClient(
        mongodb_uri,
        serverSelectionTimeoutMS=5000
    )

    # Verify that MongoDB is reachable
    client.admin.command("ping")

    database = client[database_name]

    return client, database
