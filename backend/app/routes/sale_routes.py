
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, status

from backend.app.models.sale import SaleCreate, SaleResponse
from backend.app.models.user import UserRole
from backend.app.repositories.sale_repository import (
    SaleRepository,
    ProductUnavailableError,
    InsufficientStockError
)
from backend.app.services.sale_service import (
    SaleService,
    InvalidSaleDataError
)
from backend.app.utils.auth_dependencies import get_current_user


router = APIRouter(
    prefix="/api/sales",
    tags=["Sales & Billing"]
)


def get_sale_service(request: Request):
    repository = SaleRepository(
        request.app.state.database,
        request.app.state.mongodb_client
    )
    return SaleService(repository)


def format_sale(sale):
    return SaleResponse(
        id=str(sale["_id"]),
        invoice_number=sale["invoice_number"],
        cashier_id=str(sale["cashier_id"]),
        cashier_email=sale["cashier_email"],
        items=[
            {
                **item,
                "product_id": str(item["product_id"])
            }
            for item in sale["items"]
        ],
        subtotal=sale["subtotal"],
        total=sale["total"],
        payment_method=sale["payment_method"],
        created_at=sale["created_at"]
    )


@router.post(
    "",
    response_model=SaleResponse,
    status_code=status.HTTP_201_CREATED
)
def create_sale(
    sale_data: SaleCreate,
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    service = get_sale_service(request)

    try:
        sale = service.create_sale(
            sale_data.model_dump(),
            ObjectId(current_user["_id"])
        )

        return format_sale(sale)

    except InvalidSaleDataError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except ProductUnavailableError as error:
        raise HTTPException(status_code=404, detail=str(error))

    except InsufficientStockError as error:
        raise HTTPException(status_code=409, detail=str(error))

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("", response_model=list[SaleResponse])
def get_sales_history(
    request: Request,
    limit: int = 50,
    skip: int = 0,
    current_user: dict = Depends(get_current_user)
):
    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Limit must be between 1 and 100."
        )

    if skip < 0:
        raise HTTPException(
            status_code=400,
            detail="Skip cannot be negative."
        )

    service = get_sale_service(request)

    sales = service.get_sales_history(
        limit=limit,
        skip=skip
    )

    return [format_sale(sale) for sale in sales]