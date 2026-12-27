import json
import sqlite3
from datetime import date

from domain.devices.factory import create_device

# classification and consumption can be empty (NULL):
# a mechanical device uses one and an electrical device uses the other
DEVICES_SCHEMA = (
    "CREATE TABLE IF NOT EXISTS {table} ("
    "id TEXT PRIMARY KEY, "
    "device_type TEXT NOT NULL, "
    "hours_per_day TEXT NOT NULL, "
    "initial_cost_cents INTEGER NOT NULL, "
    "classification TEXT, "
    "consumption_kw_h REAL, "
    "technician_id INTEGER NOT NULL REFERENCES technicians(id) ON DELETE RESTRICT, "
    "status TEXT NOT NULL, "
    "intake_date TEXT NOT NULL, "
    "delivery_date TEXT)"
)

class SqliteDeviceRepository:
    def __init__(self, conn):
        self._conn = conn
        # Lets us read each column by name: row["id"]
        self._conn.row_factory = sqlite3.Row
        self._create_table()

    def _create_table(self):
        self._conn.execute(DEVICES_SCHEMA.format(table="devices"))
        self._conn.commit()

    def add(self, device):
        self._conn.execute(
            "INSERT INTO devices (id, device_type, hours_per_day, "
            "initial_cost_cents, classification, consumption_kw_h, "
            "technician_id, status, intake_date, delivery_date) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                device.id,
                device.type,
                # The list of hours is stored as JSON text
                json.dumps(list(device.hours_per_day)),
                # The cost is stored in cents (integer)
                round(device.initial_cost_price * 100),
                # If the device does not have that attribute, store None (NULL)
                getattr(device, "classification", None),
                getattr(device, "consumption_kw_h", None),
                device.technician_id,
                device.status,
                device.intake_date.isoformat(),
                # The delivery date may not exist yet
                device.delivery_date.isoformat() if device.delivery_date else None,
            ),
        )
        self._conn.commit()

    def get(self, device_id):
        row = self._conn.execute(
            "SELECT * FROM devices WHERE id = ?", (device_id,)
        ).fetchone()
        if row is None:
            return None
        return self._to_domain(row)

    def list_all(self):
        rows = self._conn.execute("SELECT * FROM devices").fetchall()
        return [self._to_domain(row) for row in rows]

    def update(self, device):
        # Every field can change except the ID
        cursor = self._conn.execute(
            "UPDATE devices SET device_type = ?, hours_per_day = ?, "
            "initial_cost_cents = ?, classification = ?, consumption_kw_h = ?, "
            "technician_id = ?, status = ?, intake_date = ?, delivery_date = ? "
            "WHERE id = ?",
            (
                device.type,
                json.dumps(list(device.hours_per_day)),
                round(device.initial_cost_price * 100),
                getattr(device, "classification", None),
                getattr(device, "consumption_kw_h", None),
                device.technician_id,
                device.status,
                device.intake_date.isoformat(),
                device.delivery_date.isoformat() if device.delivery_date else None,
                device.id,
            ),
        )
        self._conn.commit()
        # True if a row was updated, False if the device did not exist
        return cursor.rowcount > 0

    def delete(self, device_id):
        self._conn.execute("DELETE FROM devices WHERE id = ?", (device_id,))
        self._conn.commit()

    def has_technician(self, technician_id):
        row = self._conn.execute(
            "SELECT 1 FROM devices WHERE technician_id = ? LIMIT 1", (technician_id,)
        ).fetchone()
        return row is not None

    def has_pending(self, technician_id):
        row = self._conn.execute(
            "SELECT 1 FROM devices WHERE technician_id = ? AND status <> 'delivered' LIMIT 1",
            (technician_id,),
        ).fetchone()
        return row is not None

    @staticmethod
    def _to_domain(row):
        # Rebuilt with the factory, so the domain rules still apply
        return create_device(
            row["device_type"],
            row["id"],
            json.loads(row["hours_per_day"]),
            row["initial_cost_cents"] / 100,
            row["classification"],
            row["consumption_kw_h"],
            technician_id=row["technician_id"],
            status=row["status"],
            intake_date=date.fromisoformat(row["intake_date"]),
            delivery_date=date.fromisoformat(row["delivery_date"]) if row["delivery_date"] else None,
        )