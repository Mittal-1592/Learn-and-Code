
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.config.database import connect_to_mongodb
from backend.app.config.database_indexes import create_database_indexes
from backend.app.routes.auth_routes import router as auth_router
from backend.app.routes.user_routes import router as user_router
from backend.app.routes.product_routes import router as product_router
from backend.app.routes.category_routes import router as category_router
from backend.app.routes.supplier_routes import router as supplier_router
from backend.app.routes.sale_routes import router as sale_router
from backend.app.routes.dashboard_routes import router as dashboard_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    client, database = connect_to_mongodb()

    create_database_indexes(database)

    app.state.mongodb_client = client
    app.state.database = database

    print("MongoDB connected successfully!")

    yield

    client.close()
    print("MongoDB connection closed.")


app = FastAPI(lifespan=lifespan)
app.include_router(auth_router)
app.include_router(user_router)
app.include_router(product_router)
app.include_router(category_router)
app.include_router(supplier_router)
app.include_router(sale_router)
app.include_router(dashboard_router)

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
