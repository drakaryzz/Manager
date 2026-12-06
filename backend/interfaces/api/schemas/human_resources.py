from datetime import date

from pydantic import BaseModel


class EmployeeCreate(BaseModel):
    full_name: str
    position: str
    department: str
    hire_date: date
    monthly_salary: float


class EmployeeOut(BaseModel):
    id: str
    full_name: str
    position: str
    department: str
    hire_date: date
    monthly_salary: float
    active: bool
