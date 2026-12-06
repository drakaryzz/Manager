"""Inventory: items and stock movements."""
from __future__ import annotations

import re

from domain.errors import ValidationError

_SKU_PATTERN = re.compile(r"[A-Za-z0-9\-]{1,20}")


def _is_number(value) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


class InventoryItem:
    def __init__(self, sku, name, unit, min_stock=0):
        if not isinstance(sku, str) or not _SKU_PATTERN.fullmatch(sku.strip()):
            raise ValidationError("The SKU must have 1 to 20 letters, digits or hyphens.")
        if not isinstance(name, str) or not name.strip():
            raise ValidationError("The item name is required.")
        if not isinstance(unit, str) or not unit.strip():
            raise ValidationError("The unit of measure is required.")
        if not _is_number(min_stock) or min_stock < 0:
            raise ValidationError("The minimum stock must be 0 or more.")
        self.sku = sku.strip().upper()
        self.name = name.strip()
        self.unit = unit.strip()
        self.min_stock = float(min_stock)
        self.quantity = 0.0

    @staticmethod
    def _check_quantity(quantity) -> float:
        if not _is_number(quantity) or quantity <= 0:
            raise ValidationError("The quantity must be greater than 0.")
        return float(quantity)

    def add_stock(self, quantity) -> None:
        self.quantity += self._check_quantity(quantity)

    def remove_stock(self, quantity) -> None:
        amount = self._check_quantity(quantity)
        if amount > self.quantity:
            raise ValidationError(f"Insufficient stock: {self.quantity} available.")
        self.quantity -= amount

    @property
    def is_low_stock(self) -> bool:
        return self.quantity <= self.min_stock
