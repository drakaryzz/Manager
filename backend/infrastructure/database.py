import os
import sqlite3
from pathlib import Path


def get_db_path():
    explicit = os.getenv("MANAGER_DB_PATH")
    if explicit:
        return Path(explicit)
    return Path.home() / "home/camilo/Proyecto/Manager/DB" / "manager.db"



def connect():
    path = get_db_path()
    # Crea la carpeta si todavía no existe
    path.parent.mkdir(parents=True, exist_ok=True)

    # check_same_thread=False: FastAPI puede atender una petición en distintos hilos
    conn = sqlite3.connect(path, check_same_thread=False)
    # Permite leer cada columna por su nombre
    conn.row_factory = sqlite3.Row

    # SQLite ignora las claves foráneas si no se activan
    conn.execute("PRAGMA foreign_keys=ON")
    # Si otro usuario está escribiendo, espera hasta 5 segundos
    conn.execute("PRAGMA busy_timeout=5000")
    # Modo WAL: leer no bloquea a quien está escribiendo
    conn.execute("PRAGMA journal_mode=WAL")
    return conn