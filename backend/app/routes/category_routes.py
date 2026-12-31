
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, status

from backend.app.models.product import (
    CategoryCreate,
    CategoryUpdate,
    CategoryResponse
)
from backend.app.repositories.category_repository import CategoryRepository
from backend.app.services.category_service import (
    CategoryService,
    CategoryAlreadyExistsError,
    CategoryNotFoundError,
    CategoryInUseError
)
from backend.app.utils.auth_dependencies import (
    get_current_user,
    require_admin
)


router = APIRouter(
    prefix="/api/categories",
    tags=["Category Management"]
)


def get_category_service(request: Request):
    repository = CategoryRepository(request.app.state.database)
    return CategoryService(repository)


def format_category(category):
    return CategoryResponse(
        id=str(category["_id"]),
        name=category["name"],
        created_at=category["created_at"],
        updated_at=category["updated_at"]
    )


@router.post(
    "",
    response_model=CategoryResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)]
)
def create_category(
    category_data: CategoryCreate,
    request: Request
):
    service = get_category_service(request)

    try:
        category_id = service.create_category(category_data.name)
        category = service.get_category_by_id(ObjectId(category_id))

        return format_category(category)

    except CategoryAlreadyExistsError as error:
        raise HTTPException(
            status_code=409,
            detail=str(error)
        )


@router.get(
    "",
    response_model=list[CategoryResponse]
)
def get_categories(
    request: Request,
    current_user: dict = Depends(get_current_user)
):
    service = get_category_service(request)

    return [
        format_category(category)
        for category in service.get_all_categories()
    ]


@router.patch(
    "/{category_id}",
    response_model=CategoryResponse,
    dependencies=[Depends(require_admin)]
)
def update_category(
    category_id: str,
    category_data: CategoryUpdate,
    request: Request
):
    if not ObjectId.is_valid(category_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid category ID."
        )

    service = get_category_service(request)

    try:
        category = service.update_category(
            ObjectId(category_id),
            category_data.name
        )

        return format_category(category)

    except CategoryNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))

    except CategoryAlreadyExistsError as error:
        raise HTTPException(status_code=409, detail=str(error))


@router.delete(
    "/{category_id}",
    dependencies=[Depends(require_admin)]
)
def delete_category(
    category_id: str,
    request: Request
):
    if not ObjectId.is_valid(category_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid category ID."
        )

    service = get_category_service(request)

    try:
        service.delete_category(ObjectId(category_id))

        return {"message": "Category deleted successfully."}

    except CategoryNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))

    except CategoryInUseError as error:
        raise HTTPException(status_code=409, detail=str(error))
