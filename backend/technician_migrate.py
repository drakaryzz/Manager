import sqlite3
import sys
from datetime import datetime

from infrastructure.database import connect, get_db_path
from infrastructure.repositories.sqlite_device_repository import DEVICES_SCHEMA

# Equipo -> ID del técnico que queda asignado
ASIGNACION = {
    "ELE00001": 1,
    "MEC00001": 3,
    "MEC00002": 3,
    "MEC00003": 3,
}

conn = connect()
conn.isolation_level = None   # la transacción se maneja a mano

if conn.execute("PRAGMA foreign_key_list(devices)").fetchall():
    sys.exit("La base ya está migrada. No se hizo nada.")

# 1) Revisar todo antes de cambiar algo
devices = conn.execute("SELECT * FROM devices").fetchall()
specialties = dict(conn.execute("SELECT id, specialty FROM technicians").fetchall())
errors = []
for device in devices:
    technician_id = ASIGNACION.get(device["id"])
    if specialties.get(technician_id) != device["device_type"]:
        errors.append(f"{device['id']} ({device['device_type']}): falta un técnico "
                      "válido de esa especialidad en ASIGNACION")
if errors:
    sys.exit("No se cambió nada:\n" + "\n".join(errors))

# 2) Copia de seguridad
copy_path = f"{get_db_path()}.antes-{datetime.now():%Y%m%d-%H%M%S}"
copy = sqlite3.connect(copy_path)
conn.backup(copy)
copy.close()
print("Copia:", copy_path)

# 3) Reconstruir la tabla en una sola transacción
conn.execute("BEGIN IMMEDIATE")
try:
    conn.execute(DEVICES_SCHEMA.format(table="devices_new"))
    for device in devices:
        row = dict(device)
        row["technician_id"] = ASIGNACION[row["id"]]
        conn.execute(
            f"INSERT INTO devices_new ({', '.join(row)}) "
            f"VALUES ({', '.join('?' * len(row))})", tuple(row.values()))
    conn.execute("DROP TABLE devices")
    conn.execute("ALTER TABLE devices_new RENAME TO devices")
    conn.execute("COMMIT")
except BaseException:
    conn.execute("ROLLBACK")
    raise
conn.close()
print(f"Migración correcta: {len(devices)} equipos.")