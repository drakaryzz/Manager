"""Reglas de uso de los equipos (antes estaban dentro del router)."""
from domain.devices.factory import create_device
from domain.errors import Conflict, NotFound


class DeviceService:
    def __init__(self, devices, orders, evaluations, maintenance):
        self._devices = devices
        self._history = (orders, evaluations, maintenance)

    def create(self, data: dict):
        device = create_device(**data)
        if self._devices.get(device.id) is not None:
            raise Conflict("Device already exists")
        self._devices.add(device)
        return device

    def get(self, device_id: str):
        device = self._devices.get(device_id.strip().upper())
        if device is None:
            raise NotFound("Device not found")
        return device

    def list_all(self):
        return self._devices.list_all()

    def update(self, device_id: str, changes: dict):
        device = self.get(device_id)
        # Datos actuales + correcciones. La fábrica vuelve a validar todo
        data = {
            "device_type": device.type,
            "hours_per_day": list(device.hours_per_day),
            "initial_cost_price": device.initial_cost_price,
            "classification": getattr(device, "classification", None),
            "consumption_kw_h": getattr(device, "consumption_kw_h", None),
            "technician_id": device.technician_id,
            "intake_date": device.intake_date,
            **changes,
        }
        updated = create_device(id=device.id, status=device.status,
                                delivery_date=device.delivery_date, **data)
        self._devices.update(updated)
        return updated

    def change_status(self, device_id: str, status: str, delivery_date=None):
        device = self.get(device_id)
        device.change_status(status, delivery_date)
        self._devices.update(device)
        return device

    def delete(self, device_id: str) -> None:
        device = self.get(device_id)
        if any(table.list(device_id=device.id) for table in self._history):
            raise Conflict("Cannot delete a device with history.")
        self._devices.delete(device.id)