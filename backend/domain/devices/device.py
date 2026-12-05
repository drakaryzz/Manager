#Workshop equipment: abstract base class and its two types.

from __future__ import annotations

import re
from abc import ABC, abstractmethod

from backend.domain.errors import ValidationError

_ID_PATTERN = re.compile(r"[A-Za-z]{3}[0-9]{5}")

MIN_PRICE, MAX_PRICE = 100, 3000
MIN_HOURS, MAX_HOURS = 0, 24
MAX_CONSUMPTION = 150
CLASSIFICATIONS = ("A", "B", "C")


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


class Device(ABC):
    # Common data. It is abstract: only MechanicalDevice or ElectricalDevice are created.

    type = ""       # key used by the API ("mechanical" / "electrical")
    label = ""      # text to display

    def __init__(self, id, hours_per_day, initial_cost_price):
        self._id = _validate_id(id)
        self._hours_per_day = _validate_hours(hours_per_day)
        self._initial_cost_price = _validate_price(initial_cost_price)

    @property
    def id(self) -> str:
        return self._id

    @property
    def hours_per_day(self) -> tuple:
        return self._hours_per_day

    @property
    def initial_cost_price(self) -> float:
        return self._initial_cost_price

    def total_hours(self) -> int:
        return sum(self._hours_per_day)

    @abstractmethod
    def calculate_final_price(self, hourly_rate: float) -> float:
        """Each type calculates its price differently (polymorphism)."""

    @abstractmethod
    def details(self) -> str:
        """Text with the specific data for the type (classification or consumption)."""



