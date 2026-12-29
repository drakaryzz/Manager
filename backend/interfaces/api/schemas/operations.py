"""Datos que aceptan los módulos nuevos."""
from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1,
                                        max_length=500)]
Money = Annotated[float, Field(ge=0.01, le=1_000_000, allow_inf_nan=False)]


class _Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class WorkOrderCreate(_Input):
    device_id: str
    technician_id: int
    description: Text


class WorkOrderStatus(_Input):
    status: Literal["in_progress", "completed", "cancelled"]


class BudgetCreate(_Input):
    work_order_id: int
    labor_hours: float = Field(ge=0, le=1000, allow_inf_nan=False)
    hourly_rate: Money
    parts_cost: float = Field(default=0, ge=0, le=1_000_000, allow_inf_nan=False)


class BudgetDecision(_Input):
    status: Literal["approved", "rejected"]


class TransactionCreate(_Input):
    kind: Literal["income", "expense"]
    amount: Money
    concept: Text
    budget_id: int | None = None


class EvaluationCreate(_Input):
    device_id: str
    technician_id: int
    condition: Literal["good", "fair", "poor"]
    diagnosis: Text


class MaintenanceCreate(_Input):
    device_id: str
    description: Text
    scheduled_date: date