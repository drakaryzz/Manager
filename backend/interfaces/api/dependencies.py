# backend/interfaces/api/dependencies.py
from functools import lru_cache


class _TempDeviceRepository:
    """Temporary in-memory store, replace with the real repository later."""

    def __init__(self) -> None:
        self._items: dict[str, object] = {}

    def add(self, device) -> None:
        self._items[device.id] = device

    def get(self, device_id: str):
        return self._items.get(device_id)


@lru_cache
def get_device_repository() -> _TempDeviceRepository:
    return _TempDeviceRepository()