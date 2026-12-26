
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, status

from backend.app.models.supplier import (
    SupplierCreate,
    SupplierUpdate,
    SupplierResponse
)
from backend.app.repositories.supplier_repository import SupplierRepository
from backend.app.services.supplier_service import (
    SupplierService,
    SupplierAlreadyExistsError,
    SupplierNotFoundError,
    SupplierInUseError,
    SupplierValidationError
)
from backend.app.utils.auth_dependencies import (
    get_current_user,
    require_admin
)


router = APIRouter(
    prefix="/api/suppliers",
    tags=["Supplier Management"]
)


def get_supplier_service(request: Request):
    repository = SupplierRepository(request.app.state.database)
    return SupplierService(repository)


def format_supplier(supplier):
    return SupplierResponse(
        id=str(supplier["_id"]),
        name=supplier["name"],
        contact_person=supplier.get("contact_person"),
        phone=supplier["phone"],
        email=supplier.get("email"),
        address=supplier.get("address"),
        is_active=supplier["is_active"],
        created_at=supplier["created_at"],
        updated_at=supplier["updated_at"]
    )


@router.post(
    "",
    response_model=SupplierResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)]
)
def create_supplier(
    supplier_data: SupplierCreate,
    request: Request
):
    service = get_supplier_service(request)

    try:
        supplier_id = service.create_supplier(
            supplier_data.model_dump(exclude_none=True)
        )

        supplier = service.get_supplier_by_id(supplier_id)
        return format_supplier(supplier)

    except SupplierAlreadyExistsError as error:
        raise HTTPException(status_code=409, detail=str(error))

    except SupplierValidationError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get(
    "",
    response_model=list[SupplierResponse]
)
def get_suppliers(
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    service = get_supplier_service(request)

    return [
        format_supplier(supplier)
        for supplier in service.get_all_suppliers()
    ]


@router.get(
    "/{supplier_id}",
    response_model=SupplierResponse
)
def get_supplier(
    supplier_id: str,
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    if not ObjectId.is_valid(supplier_id):
        raise HTTPException(status_code=400, detail="Invalid supplier ID.")

    service = get_supplier_service(request)

    try:
        supplier = service.get_supplier_by_id(supplier_id)
        return format_supplier(supplier)

    except SupplierNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.patch(
    "/{supplier_id}",
    response_model=SupplierResponse,
    dependencies=[Depends(require_admin)]
)
def update_supplier(
    supplier_id: str,
    supplier_data: SupplierUpdate,
    request: Request
):
    if not ObjectId.is_valid(supplier_id):
        raise HTTPException(status_code=400, detail="Invalid supplier ID.")

    service = get_supplier_service(request)

    try:
        supplier = service.update_supplier(
            supplier_id,
            supplier_data.model_dump(exclude_unset=True)
        )
        return format_supplier(supplier)

    except SupplierNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))

    except SupplierAlreadyExistsError as error:
        raise HTTPException(status_code=409, detail=str(error))

    except SupplierValidationError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.delete(
    "/{supplier_id}",
    dependencies=[Depends(require_admin)]
)
def deactivate_supplier(
    supplier_id: str,
    request: Request
):
    if not ObjectId.is_valid(supplier_id):
        raise HTTPException(status_code=400, detail="Invalid supplier ID.")

    service = get_supplier_service(request)

    try:
        service.deactivate_supplier(supplier_id)
        return {"message": "Supplier deactivated successfully."}

    except SupplierNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))

    except SupplierInUseError as error:
        raise HTTPException(status_code=409, detail=str(error))
