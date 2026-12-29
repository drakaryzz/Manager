"""Evaluaciones (diagnóstico de un equipo) y mantenimientos programados."""
from datetime import date

from domain.errors import Conflict, NotFound, ValidationError


class MaintenanceService:
    def __init__(self, evaluations, maintenance, devices, technicians):
        self._evaluations = evaluations
        self._maintenance = maintenance
        self._devices = devices
        self._technicians = technicians

    def _device_id(self, device_id: str) -> str:
        device = self._devices.get(device_id.strip().upper())
        if device is None:
            raise NotFound("Device not found")
        return device.id

    def evaluate(self, device_id, technician_id, condition, diagnosis):
        device_id = self._device_id(device_id)
        if self._technicians.get(technician_id) is None:
            raise NotFound("Technician not found")
        return self._evaluations.add({
            "device_id": device_id, "technician_id": technician_id,
            "condition": condition, "diagnosis": diagnosis,
            "date": date.today().isoformat()})

    def list_evaluations(self, device_id=None):
        filters = {"device_id": device_id.strip().upper()} if device_id else {}
        return self._evaluations.list(**filters)

    def schedule(self, device_id, description, scheduled_date: date):
        if scheduled_date < date.today():
            raise ValidationError("The scheduled date cannot be in the past.")
        return self._maintenance.add({
            "device_id": self._device_id(device_id), "description": description,
            "scheduled_date": scheduled_date.isoformat()})

    def list_maintenance(self, pending: bool = False):
        rows = self._maintenance.list()
        return [r for r in rows if r["completed_date"] is None] if pending else rows

    def complete(self, maintenance_id: int):
        item = self._maintenance.get(maintenance_id)
        if item is None:
            raise NotFound("Maintenance not found")
        if item["completed_date"]:
            raise Conflict("This maintenance was already completed.")
        return self._maintenance.update(
            maintenance_id, {"completed_date": date.today().isoformat()})