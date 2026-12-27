from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

Status = Literal["under_review", "in_repair", "ready_for_pickup", "delivered"]
 

class DeviceCreate(BaseModel):
    device_type: Literal["mechanical", "electrical"]
    id: str
    hours_per_day: list[int]
    initial_cost_price: float
    classification: Optional[str] = None      # mechanical only
    consumption_kw_h: Optional[float] = None  # electrical only
    technician_id: int = Field(..., gt=0)
    status: Status = "under_review"
    intake_date: Optional[date] = None        # if not sent, it is today
    delivery_date: Optional[date] = None


class DeviceUpdate(BaseModel):
    # Only send the fields you want to correct.
    # "forbid": sending id, status or any unknown field is an error (422)
    model_config = ConfigDict(extra="forbid")

    device_type: Optional[Literal["mechanical", "electrical"]] = None
    hours_per_day: Optional[list[int]] = None
    initial_cost_price: Optional[float] = None
    classification: Optional[str] = None      # mechanical only
    consumption_kw_h: Optional[float] = None  # electrical only
    technician_id: Optional[int] = Field(None, gt=0)
    intake_date: Optional[date] = None


class StatusUpdate(BaseModel):
    status: Status                            # the next status in the flow
    delivery_date: Optional[date] = None      # required only for "delivered"


class DeviceOut(BaseModel):
    type: str
    id: str
    hours_per_day: list[int]
    initial_cost_price: float
    details: str
    final_price: float
    technician_id: int
    status: str
    intake_date: date
    delivery_date: Optional[date]