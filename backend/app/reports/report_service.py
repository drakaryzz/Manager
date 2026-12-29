"""Resumen general del taller."""
from collections import Counter


class ReportService:
    def __init__(self, devices, technicians, orders, accounting, maintenance):
        self._devices = devices
        self._technicians = technicians
        self._orders = orders
        self._accounting = accounting
        self._maintenance = maintenance

    def summary(self):
        return {
            "devices_by_status": Counter(d.status for d in self._devices.list_all()),
            "active_technicians": sum(t.active for t in self._technicians.list_all()),
            "work_orders_by_status": Counter(o["status"] for o in self._orders.list()),
            "pending_maintenance": len(self._maintenance.list_maintenance(pending=True)),
            "accounting": self._accounting.summary(),
        }