"""Operaciones básicas (guardar, buscar, listar, cambiar) para las tablas nuevas.

Los nombres de tablas y columnas salen siempre del código, nunca del usuario;
los valores se envían aparte (?) para evitar inyección SQL.
"""

SCHEMA = """
CREATE TABLE IF NOT EXISTS work_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, device_id TEXT NOT NULL,
    technician_id INTEGER NOT NULL, description TEXT NOT NULL,
    status TEXT NOT NULL, created_at TEXT NOT NULL, closed_at TEXT);
CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT, work_order_id INTEGER NOT NULL,
    labor_hours REAL NOT NULL, hourly_rate_cents INTEGER NOT NULL,
    parts_cents INTEGER NOT NULL, total_cents INTEGER NOT NULL,
    status TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS one_approved_budget
    ON budgets (work_order_id) WHERE status = 'approved';
CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL,
    amount_cents INTEGER NOT NULL, concept TEXT NOT NULL,
    budget_id INTEGER, date TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS evaluations (
    id INTEGER PRIMARY KEY AUTOINCREMENT, device_id TEXT NOT NULL,
    technician_id INTEGER NOT NULL, condition TEXT NOT NULL,
    diagnosis TEXT NOT NULL, date TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS maintenance (
    id INTEGER PRIMARY KEY AUTOINCREMENT, device_id TEXT NOT NULL,
    description TEXT NOT NULL, scheduled_date TEXT NOT NULL,
    completed_date TEXT);
CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT,
    method TEXT NOT NULL, path TEXT NOT NULL, status_code INTEGER NOT NULL,
    created_at TEXT NOT NULL);
"""


def create_schema(conn):
    conn.executescript(SCHEMA)


class Table:
    def __init__(self, conn, name):
        self.conn = conn
        self._name = name

    def lock(self):
        """Impide que otra petición escriba entre una comprobación y el guardado."""
        self.conn.execute("BEGIN IMMEDIATE")

    def add(self, data: dict) -> dict:
        columns = ", ".join(data)
        marks = ", ".join("?" for _ in data)
        cursor = self.conn.execute(
            f"INSERT INTO {self._name} ({columns}) VALUES ({marks})",
            tuple(data.values()))
        self.conn.commit()
        return self.get(cursor.lastrowid)

    def get(self, row_id: int):
        rows = self.list(id=row_id)
        return rows[0] if rows else None

    def list(self, **filters) -> list[dict]:
        sql = f"SELECT * FROM {self._name}"
        if filters:
            sql += " WHERE " + " AND ".join(f"{column} = ?" for column in filters)
        rows = self.conn.execute(sql + " ORDER BY id", tuple(filters.values()))
        return [dict(row) for row in rows.fetchall()]

    def update(self, row_id: int, changes: dict) -> dict:
        assignments = ", ".join(f"{column} = ?" for column in changes)
        self.conn.execute(f"UPDATE {self._name} SET {assignments} WHERE id = ?",
                          (*changes.values(), row_id))
        self.conn.commit()
        return self.get(row_id)