from typing import Literal, Optional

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
