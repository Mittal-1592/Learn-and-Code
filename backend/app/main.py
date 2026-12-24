
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.config.database import connect_to_mongodb


@asynccontextmanager
async def lifespan(app: FastAPI):
    client, database = connect_to_mongodb()

    app.state.mongodb_client = client
    app.state.database = database

    print("MongoDB connected successfully!")

    yield

    client.close()
    print("MongoDB connection closed.")


app = FastAPI(lifespan=lifespan)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/health/db")
def database_health_check():
    app.state.database.command("ping")

    return {
        "status": "connected",
        "database": app.state.database.name
    }
