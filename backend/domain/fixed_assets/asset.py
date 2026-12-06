"""Fixed assets with straight-line depreciation."""
from __future__ import annotations

from datetime import date

from domain.errors import ValidationError


def _is_number(value) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


class FixedAsset:
    def __init__(self, id, name, acquisition_cost, acquisition_date, useful_life_years,
                 residual_value=0):
        if not isinstance(name, str) or not name.strip():
            raise ValidationError("The asset name is required.")
        if not _is_number(acquisition_cost) or acquisition_cost <= 0:
            raise ValidationError("The acquisition cost must be greater than 0.")
        if not isinstance(acquisition_date, date):
            raise ValidationError("The acquisition date is not valid.")
        if isinstance(useful_life_years, bool) or not isinstance(useful_life_years, int) \
                or useful_life_years < 1:
            raise ValidationError("The useful life must be a whole number of years (1 or more).")
        if not _is_number(residual_value) or not (0 <= residual_value < acquisition_cost):
            raise ValidationError("The residual value must be between 0 and the acquisition cost.")
        self.id = id
        self.name = name.strip()
        self.acquisition_cost = float(acquisition_cost)
        self.acquisition_date = acquisition_date
        self.useful_life_years = useful_life_years
        self.residual_value = float(residual_value)

    @property
    def annual_depreciation(self) -> float:
        return round((self.acquisition_cost - self.residual_value) / self.useful_life_years, 2)

    def accumulated_depreciation(self, as_of: date) -> float:
        if as_of <= self.acquisition_date:
            return 0.0
        years = (as_of - self.acquisition_date).days / 365.25
        years = min(years, self.useful_life_years)
        return round((self.acquisition_cost - self.residual_value) / self.useful_life_years * years, 2)

    def book_value(self, as_of: date) -> float:
        return round(self.acquisition_cost - self.accumulated_depreciation(as_of), 2)
