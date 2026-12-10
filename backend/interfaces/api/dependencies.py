# backend/interfaces/api/dependencies.py
from fastapi import Depends

from infrastructure.database import connect
from infrastructure.repositories.sqlite_device_repository import SqliteDeviceRepository


def get_connection():
    # Se abre una conexión por cada petición
    conn = connect()
    try:
        yield conn
    finally:
        # Al terminar la petición, la conexión se cierra
        conn.close()


def get_device_repository(conn=Depends(get_connection)) -> SqliteDeviceRepository:
    return SqliteDeviceRepository(conn)