from datetime import date
from typing import Optional

from pydantic import BaseModel


class TaskIn(BaseModel):
    description: str
    responsible_id: Optional[str] = None  # employee id


class TaskOut(BaseModel):
    description: str
    responsible_id: Optional[str]
    done: bool


class WorkPlanCreate(BaseModel):
    title: str
    start_date: date
    end_date: date
    tasks: list[TaskIn]


class WorkPlanOut(BaseModel):
    id: str
    title: str
    start_date: date
    end_date: date
    tasks: list[TaskOut]
    progress_percent: float
