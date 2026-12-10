from fastapi import APIRouter, Depends, HTTPException, status

from domain.devices.device import Device
from domain.devices.factory import create_device as build_device
from interfaces.api.dependencies import get_device_repository
from interfaces.api.schemas.devices import DeviceCreate, DeviceOut

router = APIRouter()

# TEMPORARY: decide where the hourly rate really comes from
DEFAULT_HOURLY_RATE = 10.0


def _to_out(device: Device) -> DeviceOut:
    return DeviceOut(
        type=device.type,
        id=device.id,
        hours_per_day=list(device.hours_per_day),
        initial_cost_price=device.initial_cost_price,
        details=device.details(),
        final_price=device.calculate_final_price(DEFAULT_HOURLY_RATE),
        technician_id=device.technician_id,    # NUEVO
        status=device.status,                  # NUEVO
        intake_date=device.intake_date,        # NUEVO
        delivery_date=device.delivery_date,    # NUEVO
    )


@router.post("", response_model=DeviceOut, status_code=status.HTTP_201_CREATED)
def create_device(payload: DeviceCreate, repo=Depends(get_device_repository)):
    device = build_device(
        device_type=payload.device_type,
        id=payload.id,
        hours_per_day=payload.hours_per_day,
        initial_cost_price=payload.initial_cost_price,
        classification=payload.classification,
        consumption_kw_h=payload.consumption_kw_h,
        technician_id=payload.technician_id,   # NUEVO
        status=payload.status,                 # NUEVO
        intake_date=payload.intake_date,       # NUEVO
        delivery_date=payload.delivery_date,   # NUEVO
    )
    if repo.get(device.id) is not None:
        raise HTTPException(status_code=409, detail="Device already exists")
    repo.add(device)
    return _to_out(device)


@router.get("", response_model=list[DeviceOut])
def list_devices(repo=Depends(get_device_repository)):
    return [_to_out(d) for d in repo.list_all()]


@router.get("/{device_id}", response_model=DeviceOut)
def get_device(device_id: str, repo=Depends(get_device_repository)):
    device = repo.get(device_id.strip().upper())
    if device is None:
        raise HTTPException(status_code=404, detail="Device not found")
    return _to_out(device)