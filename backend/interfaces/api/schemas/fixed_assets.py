from datetime import date

from pydantic import BaseModel


class FixedAssetCreate(BaseModel):
    name: str
    acquisition_cost: float
    acquisition_date: date
    useful_life_years: int
    residual_value: float = 0


class FixedAssetOut(BaseModel):
    id: str
    name: str
    acquisition_cost: float
    acquisition_date: date
    useful_life_years: int
    residual_value: float
    annual_depreciation: float


class BookValueOut(BaseModel):
    asset_id: str
    as_of: date
    annual_depreciation: float
    accumulated_depreciation: float
    book_value: float
