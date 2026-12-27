# Workshop equipment: abstract base class and its two types.

from __future__ import annotations

import re
from abc import ABC, abstractmethod
from datetime import date

from domain.errors import ValidationError

_ID_PATTERN = re.compile(r"[A-Za-z]{3}[0-9]{5}")

MIN_PRICE, MAX_PRICE = 100, 3000
MIN_HOURS, MAX_HOURS = 0, 24
MAX_CONSUMPTION = 150
CLASSIFICATIONS = ("A", "B", "C")
STATUSES = ("under_review", "in_repair", "ready_for_pickup", "delivered")


def _is_number(value) -> bool:
    # bool is a subclass of int in Python: True would count as 1, so we discard it
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _validate_id(value) -> str:
    if not isinstance(value, str) or not _ID_PATTERN.fullmatch(value.strip()):
        raise ValidationError(
            "The ID must be 8 characters long: 3 letters followed by 5 digits (e.g., ABC12345).")
    return value.strip().upper()


def _validate_price(value) -> float:
    # Written this way (and not "value < MIN or value > MAX") so that NaN also fails
    if not _is_number(value) or not (MIN_PRICE <= value <= MAX_PRICE):
        raise ValidationError(
            f"The initial cost price must be between {MIN_PRICE} and {MAX_PRICE}.")
    return float(value)


def _validate_hours(values) -> tuple:
    if not isinstance(values, (list, tuple)) or len(values) == 0:
        raise ValidationError("You must enter the hours per day (e.g., 8, 6, 7).")
    for h in values:
        if isinstance(h, bool) or not isinstance(h, int):
            raise ValidationError("Hours must be integer numbers.")
        if not (MIN_HOURS <= h <= MAX_HOURS):
            raise ValidationError(
                f"Hours per day must be between {MIN_HOURS} and {MAX_HOURS}.")
    return tuple(values)  # tuple = immutable (replaces Java's .clone())


def _validate_technician_id(value) -> int:
    if not isinstance(value, int) or isinstance(value, bool) or value < 1:
        raise ValidationError("The technician id is required.")
    return value


def _validate_status(value) -> str:
    if value not in STATUSES:
        raise ValidationError(f"Status must be one of: {', '.join(STATUSES)}.")
    return value


def _validate_date(value, label) -> date:
    if not isinstance(value, date):
        raise ValidationError(f"The {label} is not a valid date.")
    return value


class Device(ABC):
    # Abstract class for the electrical and mechanical devices

    type = ""       # mechanical or electrical
    label = ""      # text to display

    def __init__(self, id, hours_per_day, initial_cost_price, *, technician_id,
                 status="under_review", intake_date=None, delivery_date=None):
        self._id = _validate_id(id)
        self._hours_per_day = _validate_hours(hours_per_day)
        self._initial_cost_price = _validate_price(initial_cost_price)
        self._technician_id = _validate_technician_id(technician_id)
        self._status = _validate_status(status)
        # If no intake date is given, the device enters today
        self._intake_date = _validate_date(intake_date or date.today(), "intake date")
        self._delivery_date = (
            _validate_date(delivery_date, "delivery date") if delivery_date is not None else None
        )
        if self._delivery_date is not None and self._delivery_date < self._intake_date:
            raise ValidationError("The delivery date cannot be before the intake date.")
        if self._status == "delivered" and self._delivery_date is None:
            raise ValidationError("A delivered device needs a delivery date.")

    @property
    def id(self) -> str:
        return self._id

    @property
    def hours_per_day(self) -> tuple:
        return self._hours_per_day

    @property
    def initial_cost_price(self) -> float:
        return self._initial_cost_price

    @property
    def technician_id(self) -> int:
        return self._technician_id

    @property
    def status(self) -> str:
        return self._status

    @property
    def intake_date(self) -> date:
        return self._intake_date

    @property
    def delivery_date(self):
        return self._delivery_date

    def total_hours(self) -> int:
        return sum(self._hours_per_day)

    def change_status(self, new_status, delivery_date=None) -> None:
        """Move the device exactly one step forward in the repair flow."""
        # 1) Validate everything first; nothing is modified until the end
        new_status = _validate_status(new_status)
        if STATUSES.index(new_status) != STATUSES.index(self._status) + 1:
            raise ValidationError(
                f"Status cannot change from '{self._status}' to '{new_status}'.")

        new_delivery_date = self._delivery_date
        if new_status == "delivered":
            if delivery_date is None:
                raise ValidationError("A delivered device needs a delivery date.")
            new_delivery_date = _validate_date(delivery_date, "delivery date")
            if new_delivery_date < self._intake_date:
                raise ValidationError("The delivery date cannot be before the intake date.")
        elif delivery_date is not None:
            raise ValidationError("The delivery date can only be set when delivering.")

        # 2) Everything is valid: now it is safe to change the device
        self._status = new_status
        self._delivery_date = new_delivery_date

    @abstractmethod
    def calculate_final_price(self, hourly_rate: float) -> float:
        """Each type calculates its price differently (polymorphism)."""

    @abstractmethod
    def details(self) -> str:
        """Text with the specific data for the type (classification or consumption)."""