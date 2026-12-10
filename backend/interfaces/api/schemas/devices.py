from typing import Literal, Optional
from datetime import date
from pydantic import BaseModel


class DeviceCreate(BaseModel):
    device_type: Literal["mechanical", "electrical"]
    id: str
    hours_per_day: list[int]
    initial_cost_price: float
    classification: Optional[str] = None      # mechanical only
    consumption_kw_h: Optional[float] = None  # electrical only


class DeviceOut(BaseModel):
    type: str
    id: str
    hours_per_day: list[int]
    initial_cost_price: float
    details: str
    final_price: float

class DeviceCreate(BaseModel):
    # ...los campos que ya tienes...
    technician_id: str
    status: Literal["under_review", "in_repair", "ready_for_pickup", "delivered"] = "under_review"
    intake_date: Optional[date] = None      # si no se envía, es hoy
    delivery_date: Optional[date] = None


class DeviceOut(BaseModel):
    # ...los campos que ya tienes...
    technician_id: str
    status: str
    intake_date: date
    delivery_date: Optional[date]
