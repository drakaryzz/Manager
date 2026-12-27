from fastapi import APIRouter, Depends, HTTPException, status

from domain.devices.device import Device
from domain.devices.factory import create_device as build_device
from domain.errors import ValidationError
from interfaces.api.dependencies import (get_device_repository, get_technician_repository,
                                         require_admin)
from interfaces.api.schemas.devices import DeviceCreate, DeviceOut, DeviceUpdate, StatusUpdate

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
        technician_id=device.technician_id,
        status=device.status,
        intake_date=device.intake_date,
        delivery_date=device.delivery_date,
    )


def _check_technician(technicians, device: Device) -> None:
    technician = technicians.get(device.technician_id)
    if technician is None:
        raise ValidationError("The technician does not exist.")
    if not technician.active:
        raise ValidationError("The technician is not active.")
    if technician.specialty != device.type:
        raise ValidationError(f"A {technician.specialty} technician cannot take "
                              f"a {device.type} device.")


@router.post("", response_model=DeviceOut, status_code=status.HTTP_201_CREATED)
def create_device(payload: DeviceCreate, repo=Depends(get_device_repository),
                  technicians=Depends(get_technician_repository)):
    device = build_device(
        device_type=payload.device_type,
        id=payload.id,
        hours_per_day=payload.hours_per_day,
        initial_cost_price=payload.initial_cost_price,
        classification=payload.classification,
        consumption_kw_h=payload.consumption_kw_h,
        technician_id=payload.technician_id,
        status=payload.status,
        intake_date=payload.intake_date,
        delivery_date=payload.delivery_date,
    )
    if repo.get(device.id) is not None:
        raise HTTPException(status_code=409, detail="Device already exists")
    _check_technician(technicians, device)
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


@router.patch("/{device_id}", response_model=DeviceOut)
def update_device(device_id: str, payload: DeviceUpdate,
                  repo=Depends(get_device_repository),
                  technicians=Depends(get_technician_repository)):
    device = repo.get(device_id.strip().upper())
    if device is None:
        raise HTTPException(status_code=404, detail="Device not found")
    # Current data + corrections. Fields that were not sent (or are null) stay the same
    data = {
        "device_type": device.type,
        "hours_per_day": list(device.hours_per_day),
        "initial_cost_price": device.initial_cost_price,
        "classification": getattr(device, "classification", None),
        "consumption_kw_h": getattr(device, "consumption_kw_h", None),
        "technician_id": device.technician_id,
        "intake_date": device.intake_date,
        **payload.model_dump(exclude_none=True),
    }
    # Rebuilt with the factory, so every domain rule is checked before saving
    updated = build_device(id=device.id, status=device.status,
                           delivery_date=device.delivery_date, **data)
    if (updated.technician_id, updated.type) != (device.technician_id, device.type):
        _check_technician(technicians, updated)
    repo.update(updated)
    return _to_out(updated)


@router.patch("/{device_id}/status", response_model=DeviceOut)
def change_device_status(device_id: str, payload: StatusUpdate,
                         repo=Depends(get_device_repository)):
    device = repo.get(device_id.strip().upper())
    if device is None:
        raise HTTPException(status_code=404, detail="Device not found")
    # ValidationError (422) is raised by the domain if the change is not allowed
    device.change_status(payload.status, payload.delivery_date)
    repo.update(device)
    return _to_out(device)


@router.delete("/{device_id}", status_code=status.HTTP_204_NO_CONTENT,
               dependencies=[Depends(require_admin)])
def delete_device(device_id: str, repo=Depends(get_device_repository)):
    device = repo.get(device_id.strip().upper())
    if device is None:
        raise HTTPException(status_code=404, detail="Device not found")
    if device.status == "delivered":
        raise HTTPException(status_code=409, detail="A delivered device cannot be deleted")
    repo.delete(device.id)