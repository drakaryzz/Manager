from typing import Literal

from pydantic import BaseModel


class ItemCreate(BaseModel):
    sku: str
    name: str
    unit: str
    min_stock: float = 0


class ItemOut(BaseModel):
    sku: str
    name: str
    unit: str
    min_stock: float
    quantity: float
    is_low_stock: bool


class MovementIn(BaseModel):
    movement_type: Literal["in", "out"]
    quantity: float
