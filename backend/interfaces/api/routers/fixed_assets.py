from datetime import date
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from domain.fixed_assets.asset import FixedAsset
from interfaces.api.dependencies import get_fixed_asset_repository
from interfaces.api.schemas.fixed_assets import BookValueOut, FixedAssetCreate, FixedAssetOut

router = APIRouter()


def _to_out(a: FixedAsset) -> FixedAssetOut:
    return FixedAssetOut(
        id=a.id, name=a.name, acquisition_cost=a.acquisition_cost,
        acquisition_date=a.acquisition_date, useful_life_years=a.useful_life_years,
        residual_value=a.residual_value, annual_depreciation=a.annual_depreciation)


def _get_or_404(asset_id: str, repo) -> FixedAsset:
    asset = repo.get(asset_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Fixed asset not found")
    return asset


@router.post("", response_model=FixedAssetOut, status_code=status.HTTP_201_CREATED)
def create_fixed_asset(payload: FixedAssetCreate, repo=Depends(get_fixed_asset_repository)):
    asset = FixedAsset(uuid4().hex, payload.name, payload.acquisition_cost,
                       payload.acquisition_date, payload.useful_life_years, payload.residual_value)
    repo.add(asset)
    return _to_out(asset)


@router.get("", response_model=list[FixedAssetOut])
def list_fixed_assets(repo=Depends(get_fixed_asset_repository)):
    return [_to_out(a) for a in repo.list_all()]


@router.get("/{asset_id}", response_model=FixedAssetOut)
def get_fixed_asset(asset_id: str, repo=Depends(get_fixed_asset_repository)):
    return _to_out(_get_or_404(asset_id, repo))


@router.get("/{asset_id}/book-value", response_model=BookValueOut)
def get_book_value(asset_id: str, as_of: Optional[date] = None,
                   repo=Depends(get_fixed_asset_repository)):
    asset = _get_or_404(asset_id, repo)
    when = as_of or date.today()
    return BookValueOut(
        asset_id=asset.id, as_of=when, annual_depreciation=asset.annual_depreciation,
        accumulated_depreciation=asset.accumulated_depreciation(when),
        book_value=asset.book_value(when))
