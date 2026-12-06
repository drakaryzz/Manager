from functools import lru_cache

from infrastructure.repositories.repository import EquipmentRepository


@lru_cache
def get_device_repository() -> EquipmentRepository:
    return EquipmentRepository()
# backend/infrastructure/repositories/device_repository.py
class InMemoryDeviceRepository:
    def __init__(self) -> None:
        self._items: dict[str, object] = {}

    def add(self, device) -> None:
        self._items[device.id] = device

    def get(self, device_id: str):
        return self._items.get(device_id)

    def list_all(self) -> list:
        return list(self._items.values())