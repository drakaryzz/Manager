# The workshop and its collection of devices (equivalent to TTaller).
from __future__ import annotations

from backend.domain.devices.device import Device
from backend.domain.errors import Conflict, ValidationError, NotFound


class Workshop:
    def __init__(self, name: str, address: str, hourly_rate: float):
        if not isinstance(hourly_rate, (int, float)) or hourly_rate < 0:
            raise ValidationError("The hourly rate cannot be negative.")
        self.name = name
        self.address = address
        self.hourly_rate = float(hourly_rate)
        # dict instead of list: searching by ID is direct and preserves insertion order
        self._devices: dict[str, Device] = {}

    @staticmethod
    def _normalize_device_id(device_id: str) -> str:
        return str(device_id).strip().upper()

    def add_device(self, device: Device) -> None:
        key = self._normalize_device_id(device.id)
        if key in self._devices:
            raise Conflict(f"Device {key} already exists.")
        self._devices[key] = device

    def get_device(self, device_id: str) -> Device:
        key = self._normalize_device_id(device_id)
        try:
            return self._devices[key]
        except KeyError:
            raise NotFound(f"Device {key} not found.") from None

    def replace_device(self, device_id: str, new_device: Device) -> None:
        current = self.get_device(device_id)  # raises NotFound if missing
        if self._normalize_device_id(new_device.id) != self._normalize_device_id(current.id):
            raise ValidationError("The ID of a device cannot be changed.")
        key = self._normalize_device_id(current.id)
        self._devices[key] = new_device  # same key: preserves its position

    def remove_device(self, device_id: str) -> None:
        self.get_device(device_id)  # raises NotFound if missing
        del self._devices[self._normalize_device_id(device_id)]

    def clear(self) -> None:
        self._devices.clear()

    def list_devices(self) -> list[Device]:
        return list(self._devices.values())  # copy: nobody touches the internal dict

    def calculate_total_price(self) -> float:
        return sum(d.calculate_final_price(self.hourly_rate) for d in self._devices.values())

    def list_ids_with_fewest_hours(self) -> list[str]:
        """IDs of all devices with the fewest hours (there can be a tie)."""
        if not self._devices:
            return []
        fewest = min(d.total_hours() for d in self._devices.values())
        return [d.id for d in self._devices.values() if d.total_hours() == fewest]