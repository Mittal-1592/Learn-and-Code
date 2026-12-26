from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class SupplierCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    contact_person: Optional[str] = Field(default=None, max_length=100)
    phone: str = Field(
        min_length=10,
        max_length=10,
        pattern=r"^[6-9][0-9]{9}$"
    )
    email: Optional[EmailStr] = None
    address: Optional[str] = Field(default=None, max_length=250)


class SupplierUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    contact_person: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(
        default=None,
        min_length=10,
        max_length=10,
        pattern=r"^[6-9][0-9]{9}$"
    )
    email: Optional[EmailStr] = None
    address: Optional[str] = Field(default=None, max_length=250)


class SupplierResponse(BaseModel):
    id: str
    name: str
    contact_person: Optional[str] = None
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime
