"""Órdenes de trabajo: open -> in_progress -> completed (o cancelled)."""
from datetime import date

from domain.errors import NotFound, ValidationError

# Desde cada estado, a cuáles se puede pasar
TRANSITIONS = {"open": ("in_progress", "cancelled"),
               "in_progress": ("completed", "cancelled"),
               "completed": (), "cancelled": ()}


class WorkOrderService:
    def __init__(self, orders, devices, technicians):
        self._orders = orders
        self._devices = devices
        self._technicians = technicians

    def create(self, device_id: str, technician_id: int, description: str):
        device = self._devices.get(device_id.strip().upper())
        if device is None:
            raise NotFound("Device not found")
        technician = self._technicians.get(technician_id)
        if technician is None:
            raise NotFound("Technician not found")
        if not technician.active:
            raise ValidationError("Technician is not active.")
        return self._orders.add({
            "device_id": device.id, "technician_id": technician_id,
            "description": description, "status": "open",
            "created_at": date.today().isoformat()})

    def get(self, order_id: int):
        order = self._orders.get(order_id)
        if order is None:
            raise NotFound("Work order not found")
        return order

    def list(self, **filters):
        return self._orders.list(**filters)

    def change_status(self, order_id: int, status: str):
        self._orders.lock()
        order = self.get(order_id)
        if status not in TRANSITIONS[order["status"]]:
            raise ValidationError(
                f"Status cannot change from '{order['status']}' to '{status}'.")
        closed = date.today().isoformat() if not TRANSITIONS[status] else None
        return self._orders.update(order_id, {"status": status, "closed_at": closed})