import json
import sqlite3
from datetime import date
from domain.devices.factory import create_device


class SqliteDeviceRepository:
    def __init__(self, conn):
        self._conn = conn
        # Permite leer cada columna por su nombre: row["id"]
        self._conn.row_factory = sqlite3.Row
        self._create_table()

    def _create_table(self):
        # La clasificación y el consumo pueden quedar vacíos (NULL):
        # un equipo mecánico usa una y uno eléctrico usa la otra
        self._conn.execute(
            "CREATE TABLE IF NOT EXISTS devices ("
            "id TEXT PRIMARY KEY, "
            "device_type TEXT NOT NULL, "
            "hours_per_day TEXT NOT NULL, "
            "initial_cost_cents INTEGER NOT NULL, "
            "classification TEXT, "
            "consumption_kw_h REAL, "
            "technician_id TEXT NOT NULL, "
            "status TEXT NOT NULL, "
            "intake_date TEXT NOT NULL, "
            "delivery_date TEXT)"
        )
        self._conn.commit()

    def add(self, device):
        self._conn.execute(
            "INSERT INTO devices (id, device_type, hours_per_day, "
            "initial_cost_cents, classification, consumption_kw_h) "
            "VALUES (?, ?, ?, ?, ?, ?,?,?,?,?)",
            (
                device.id,
                device.type,
                # La lista de horas se guarda como texto JSON
                json.dumps(list(device.hours_per_day)),
                # El costo se guarda en centavos (entero)
                round(device.initial_cost_price * 100),
                # Si el equipo no tiene ese atributo, se guarda None (NULL)
                getattr(device, "classification", None),
                getattr(device, "consumption_kw_h", None),
                device.technician_id,
                device.status,
                device.intake_date.isoformat(),
                # La fecha de entrega puede no existir todavía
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

    @staticmethod
    def _to_domain(row):
        # Se reconstruye con la fábrica, así las reglas del dominio siguen aplicando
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