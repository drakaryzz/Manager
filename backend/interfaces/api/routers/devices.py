from fastapi import APIRouter, Depends, status

from domain.devices.device import Device
from interfaces.api.dependencies import get_device_service, require_permission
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


READ = [Depends(require_permission("devices:read"))]
WRITE = [Depends(require_permission("devices:write"))]


@router.post("", response_model=DeviceOut, status_code=status.HTTP_201_CREATED,
             dependencies=WRITE)
def create_device(payload: DeviceCreate, service=Depends(get_device_service)):
    return _to_out(service.create(payload.model_dump()))


@router.get("", response_model=list[DeviceOut], dependencies=READ)
def list_devices(service=Depends(get_device_service)):
    return [_to_out(d) for d in service.list_all()]


@router.get("/{device_id}", response_model=DeviceOut, dependencies=READ)
def get_device(device_id: str, service=Depends(get_device_service)):
    return _to_out(service.get(device_id))


@router.patch("/{device_id}", response_model=DeviceOut, dependencies=WRITE)
def update_device(device_id: str, payload: DeviceUpdate,
                  service=Depends(get_device_service)):
    return _to_out(service.update(device_id, payload.model_dump(exclude_none=True)))


@router.patch("/{device_id}/status", response_model=DeviceOut, dependencies=WRITE)
def change_device_status(device_id: str, payload: StatusUpdate,
                         service=Depends(get_device_service)):
    return _to_out(service.change_status(device_id, payload.status,
                                         payload.delivery_date))


@router.delete("/{device_id}", status_code=status.HTTP_204_NO_CONTENT,
               dependencies=[Depends(require_permission("devices:delete"))])
def delete_device(device_id: str, service=Depends(get_device_service)):
    service.delete(device_id)