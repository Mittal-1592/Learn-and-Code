
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from backend.app.models.product import (
    ProductCreate,
    ProductUpdate,
    ProductAdminResponse,
    ProductCashierResponse,
    StockAdjustmentCreate
)
from backend.app.repositories.product_repository import ProductRepository
from backend.app.services.product_service import (
    ProductService,
    ProductAlreadyExistsError,
    ProductNotFoundError,
    InvalidCategoryError,
    InvalidProductDataError,
    InsufficientStockError
)
from backend.app.utils.auth_dependencies import (
    get_current_user,
    require_admin
)
from backend.app.models.user import UserRole


router = APIRouter(
    prefix="/api/products",
    tags=["Product Management"]
)

def get_product_service(request: Request):
    repository = ProductRepository(
        request.app.state.database,
        request.app.state.mongodb_client
    )
    return ProductService(repository)


def format_product(product, database, include_cost_price):
    category = database.categories.find_one({
        "_id": product["category_id"]
    })

    common_data = {
        "id": str(product["_id"]),
        "name": product["name"],
        "category_id": str(product["category_id"]),
        "category_name": category["name"] if category else "Unknown",
        "sku": product["sku"],
        "selling_price": product["selling_price"],
        "quantity": product["quantity"]
    }

    if include_cost_price:
        return ProductAdminResponse(
            **common_data,
            cost_price=product["cost_price"],
            reorder_level=product["reorder_level"],
            supplier_id=(
                str(product["supplier_id"])
                if product.get("supplier_id") else None
            ),
            is_active=product["is_active"],
            created_at=product["created_at"],
            updated_at=product["updated_at"]
        )

    return ProductCashierResponse(**common_data)


@router.post(
    "",
    response_model=ProductAdminResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)]
)
def create_product(
    product_data: ProductCreate,
    request: Request
):
    service = get_product_service(request)

    try:
        product_id = service.create_product(
            product_data.model_dump()
        )

        product = service.get_product_by_id(ObjectId(product_id))

        return format_product(
            product,
            request.app.state.database,
            True
        )

    except ProductAlreadyExistsError as error:
        raise HTTPException(status_code=409, detail=str(error))

    except InvalidCategoryError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except InvalidProductDataError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("")
def get_products(
    request: Request,
    search: str | None = None,
    category_id: str | None = None,
    current_user: dict = Depends(get_current_user)
):
    service = get_product_service(request)

    try:
        products = service.get_all_products(
            search=search,
            category_id=category_id
        )

        is_admin = current_user["role"] == UserRole.ADMIN.value

        return [
            format_product(
                product,
                request.app.state.database,
                is_admin
            )
            for product in products
        ]

    except InvalidCategoryError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/low-stock")
def get_low_stock_products(
    request: Request,
    current_user: dict = Depends(require_admin)
):
    service = get_product_service(request)

    products = service.get_all_products(low_stock=True)

    return [
        format_product(
            product,
            request.app.state.database,
            True
        )
        for product in products
    ]


@router.get("/{product_id}")
def get_product(
    product_id: str,
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    if not ObjectId.is_valid(product_id):
        raise HTTPException(status_code=400, detail="Invalid product ID.")

    service = get_product_service(request)

    try:
        product = service.get_product_by_id(ObjectId(product_id))

        is_admin = current_user["role"] == UserRole.ADMIN.value

        return format_product(
            product,
            request.app.state.database,
            is_admin
        )

    except ProductNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.patch(
    "/{product_id}",
    response_model=ProductAdminResponse,
    dependencies=[Depends(require_admin)]
)
def update_product(
    product_id: str,
    product_data: ProductUpdate,
    request: Request
):
    if not ObjectId.is_valid(product_id):
        raise HTTPException(status_code=400, detail="Invalid product ID.")

    service = get_product_service(request)

    try:
        product = service.update_product(
            ObjectId(product_id),
            product_data.model_dump(exclude_unset=True)
        )

        return format_product(
            product,
            request.app.state.database,
            True
        )

    except ProductNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))

    except ProductAlreadyExistsError as error:
        raise HTTPException(status_code=409, detail=str(error))

    except InvalidCategoryError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except InvalidProductDataError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.delete(
    "/{product_id}",
    dependencies=[Depends(require_admin)]
)
def deactivate_product(
    product_id: str,
    request: Request
):
    if not ObjectId.is_valid(product_id):
        raise HTTPException(status_code=400, detail="Invalid product ID.")

    service = get_product_service(request)

    try:
        service.deactivate_product(ObjectId(product_id))
        return {"message": "Product deactivated successfully."}

    except ProductNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.post(
    "/{product_id}/stock-adjustments",
    dependencies=[Depends(require_admin)]
)
def adjust_product_stock(
    product_id: str,
    adjustment: StockAdjustmentCreate,
    request: Request,
    current_user: dict = Depends(require_admin)
):
    if not ObjectId.is_valid(product_id):
        raise HTTPException(status_code=400, detail="Invalid product ID.")

    service = get_product_service(request)

    try:
        product = service.adjust_stock(
            ObjectId(product_id),
            adjustment.change,
            adjustment.reason,
            current_user["_id"]
        )

        return {
            "message": "Stock adjusted successfully.",
            "product_id": str(product["_id"]),
            "quantity": product["quantity"]
        }

    except ProductNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))

    except InsufficientStockError as error:
        raise HTTPException(status_code=409, detail=str(error))

    except InvalidProductDataError as error:
        raise HTTPException(status_code=400, detail=str(error))
