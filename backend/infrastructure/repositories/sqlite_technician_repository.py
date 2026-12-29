import sqlite3
from dataclasses import replace

from domain.technician.technician import Technician


class SqliteTechnicianRepository:
    def __init__(self, conn):
        self._conn = conn
        # Lets us read each column by name: row["id"]
        self._conn.row_factory = sqlite3.Row
        self._create_table()

    def _create_table(self):
        self._conn.execute(
            "CREATE TABLE IF NOT EXISTS technicians ("
            "id INTEGER PRIMARY KEY AUTOINCREMENT, "
            "name TEXT NOT NULL, "
            "last_name TEXT NOT NULL, "
            "specialty TEXT NOT NULL, "
            "max_weekly_hours INTEGER NOT NULL, "
            "active INTEGER NOT NULL)"
        )
        self._conn.commit()

    def add(self, technician):
        cursor = self._conn.execute(
            "INSERT INTO technicians "
            "(name, last_name, specialty, max_weekly_hours, active) "
            "VALUES (?, ?, ?, ?, ?)",
            (
                technician.name,
                technician.last_name,
                technician.specialty,
                technician.max_weekly_hours,
                # SQLite has no boolean type: 1 or 0
                int(technician.active),
            ),
        )
        self._conn.commit()
        # A copy of the technician with the id the database generated
        return replace(technician, id=cursor.lastrowid)

    def get(self, technician_id):
        row = self._conn.execute(
            "SELECT * FROM technicians WHERE id = ?", (technician_id,)
        ).fetchone()
        if row is None:
            return None
        return self._to_domain(row)

    def list_all(self):
        rows = self._conn.execute("SELECT * FROM technicians").fetchall()
        return [self._to_domain(row) for row in rows]

    def update(self, technician):
            cursor = self._conn.execute(
                "UPDATE technicians SET name = ?, last_name = ?, specialty = ?, "
                "max_weekly_hours = ?, active = ? WHERE id = ?",
                (technician.name, technician.last_name, technician.specialty,
                 technician.max_weekly_hours, int(technician.active), technician.id),
            )
            self._conn.commit()
            return cursor.rowcount > 0
    
    def delete(self, technician_id):
            cursor = self._conn.execute(
                "DELETE FROM technicians WHERE id = ?", (technician_id,))
            self._conn.commit()
            return cursor.rowcount > 0

    @staticmethod
    def _to_domain(row):
        return Technician(
            id=row["id"],
            name=row["name"],
            last_name=row["last_name"],
            specialty=row["specialty"],
            max_weekly_hours=row["max_weekly_hours"],
            active=bool(row["active"]),
        )