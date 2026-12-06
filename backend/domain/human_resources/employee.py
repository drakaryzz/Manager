"""Human resources: employees."""
from __future__ import annotations

from datetime import date

from domain.errors import ValidationError


def _text(value, label) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValidationError(f"{label} is required.")
    return value.strip()


class Employee:
    def __init__(self, id, full_name, position, department, hire_date, monthly_salary):
        if not isinstance(hire_date, date):
            raise ValidationError("The hire date is not valid.")
        if isinstance(monthly_salary, bool) or not isinstance(monthly_salary, (int, float)) \
                or monthly_salary < 0:
            raise ValidationError("The monthly salary must be a number greater than or equal to 0.")
        self.id = id
        self.full_name = _text(full_name, "The full name")
        self.position = _text(position, "The position")
        self.department = _text(department, "The department")
        self.hire_date = hire_date
        self.monthly_salary = float(monthly_salary)
        self.active = True

    def deactivate(self) -> None:
        self.active = False
