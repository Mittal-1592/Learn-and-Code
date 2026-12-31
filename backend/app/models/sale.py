
from datetime import datetime
from enum import Enum
from typing import List

from pydantic import BaseModel, ConfigDict, Field


class PaymentMethod(str, Enum):
    CASH = "cash"
    UPI = "upi"
    CARD = "card"


class SaleItemCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: str = Field(min_length=1)
    quantity: int = Field(gt=0)


class SaleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    items: List[SaleItemCreate] = Field(min_length=1)
    payment_method: PaymentMethod


class SaleItemResponse(BaseModel):
    product_id: str
    product_name: str
    sku: str
    selling_price: float
    quantity: int
    line_total: float


class SaleResponse(BaseModel):
    id: str
    invoice_number: str
    cashier_id: str
    cashier_email: str
    items: List[SaleItemResponse]
    subtotal: float
    total: float
    payment_method: PaymentMethod
    created_at: datetime
