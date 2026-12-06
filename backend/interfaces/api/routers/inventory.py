from fastapi import APIRouter, Depends, HTTPException, status

from domain.inventory.item import InventoryItem
from interfaces.api.dependencies import get_inventory_repository
from interfaces.api.schemas.inventory import ItemCreate, ItemOut, MovementIn

router = APIRouter()


def _to_out(i: InventoryItem) -> ItemOut:
    return ItemOut(sku=i.sku, name=i.name, unit=i.unit, min_stock=i.min_stock,
                   quantity=i.quantity, is_low_stock=i.is_low_stock)


def _get_or_404(sku: str, repo) -> InventoryItem:
    item = repo.get(sku.strip().upper())
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.post("/items", response_model=ItemOut, status_code=status.HTTP_201_CREATED)
def create_item(payload: ItemCreate, repo=Depends(get_inventory_repository)):
    item = InventoryItem(payload.sku, payload.name, payload.unit, payload.min_stock)
    if repo.get(item.sku) is not None:
        raise HTTPException(status_code=409, detail="Item already exists")
    repo.add(item)
    return _to_out(item)


@router.get("/items", response_model=list[ItemOut])
def list_items(low_stock: bool = False, repo=Depends(get_inventory_repository)):
    items = repo.list_all()
    if low_stock:
        items = [i for i in items if i.is_low_stock]
    return [_to_out(i) for i in items]


@router.get("/items/{sku}", response_model=ItemOut)
def get_item(sku: str, repo=Depends(get_inventory_repository)):
    return _to_out(_get_or_404(sku, repo))


@router.post("/items/{sku}/movements", response_model=ItemOut)
def register_movement(sku: str, payload: MovementIn, repo=Depends(get_inventory_repository)):
    item = _get_or_404(sku, repo)
    if payload.movement_type == "in":
        item.add_stock(payload.quantity)
    else:
        item.remove_stock(payload.quantity)
    return _to_out(item)
