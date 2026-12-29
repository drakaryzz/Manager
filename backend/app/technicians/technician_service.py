"""Reglas de uso de los técnicos (antes estaban dentro del router)."""
import re
from dataclasses import replace

from domain.errors import Conflict, NotFound
from domain.technician.technician import Technician


def _refers_to(device_technician_id, technician_id):
    # Los equipos guardan el id como texto: "TEC00001" es el técnico 1
    match = re.fullmatch(r"(?:TEC-?)?(\d+)", device_technician_id, re.IGNORECASE)
    return match is not None and int(match.group(1)) == technician_id


class TechnicianService:
    def __init__(self, technicians, devices, orders, evaluations):
        self._technicians = technicians
        self._devices = devices
        self._history = (orders, evaluations)

    def create(self, data: dict):
        return self._technicians.add(Technician(**data))

    def get(self, technician_id: int):
        technician = self._technicians.get(technician_id)
        if technician is None:
            raise NotFound("Technician not found")
        return technician

    def list_all(self):
        return self._technicians.list_all()

    def update(self, technician_id: int, changes: dict):
        updated = replace(self.get(technician_id), **changes)
        self._technicians.update(updated)
        return updated

    def delete(self, technician_id: int) -> None:
        self.get(technician_id)
        if any(_refers_to(d.technician_id, technician_id)
               for d in self._devices.list_all()):
            raise Conflict("Cannot delete technician with assigned devices.")
        if any(table.list(technician_id=technician_id) for table in self._history):
            raise Conflict("Cannot delete technician with history.")
        self._technicians.delete(technician_id)