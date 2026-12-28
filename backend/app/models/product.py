
from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=50)
    category_id: str
    sku: str = Field(min_length=1, max_length=50)
    cost_price: int = Field(strict=True, ge=0)
    selling_price: int = Field(strict=True, ge=0)
    quantity: int = Field(strict=True, ge=0)
    reorder_level: int = Field(default=5, strict=True, ge=0)
    supplier_id: Optional[str] = None

    @field_validator("name", "sku")
    @classmethod
    def normalize_text(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty.")

        return value

    @field_validator("category_id")
    @classmethod
    def validate_category_id(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Category ID is required")

        return value

    @field_validator("supplier_id")
    @classmethod
    def normalize_supplier_id(cls, value):
        return value.strip() if value else None


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    category_id: Optional[str] = None
    sku: Optional[str] = Field(default=None, min_length=1, max_length=50)
    cost_price: Optional[int] = Field(default=None, strict=True, ge=0)
    selling_price: Optional[int] = Field(default=None, strict=True, ge=0)
    reorder_level: Optional[int] = Field(default=None, strict=True, ge=0)
    supplier_id: Optional[str] = None

    @field_validator("name", "sku")
    @classmethod
    def normalize_text(cls, value):
        if value is None:
            return value

        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty.")

        return value


class ProductAdminResponse(BaseModel):
    id: str
    name: str
    category_id: str
    category_name: str
    sku: str
    cost_price: float
    selling_price: float
    quantity: int
    reorder_level: int
    supplier_id: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ProductCashierResponse(BaseModel):
    id: str
    name: str
    category_id: str
    category_name: str
    sku: str
    selling_price: float
    quantity: int


class CategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=50)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value):
        return value.strip()


class CategoryUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=50)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value):
        return value.strip()


class CategoryResponse(BaseModel):
    id: str
    name: str
    created_at: datetime
    updated_at: datetime


class StockAdjustmentCreate(BaseModel):
    change: int = Field(strict=True)
    reason: str = Field(min_length=3, max_length=250)

    @field_validator("reason")
    @classmethod
    def normalize_reason(cls, value):
        return value.strip()
