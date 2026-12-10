import os
import tempfile
from pathlib import Path

# Los tests usan su propia base de datos temporal, nunca la real.
# Debe definirse ANTES de importar la app.
os.environ["MANAGER_DB_PATH"] = os.path.join(tempfile.mkdtemp(), "test.db")

import pytest
from fastapi.testclient import TestClient

from infrastructure.database import get_db_path
from interfaces.api.main import app


@pytest.fixture(autouse=True)
def clean_state():
    # Cada test empieza con la base de datos borrada (WAL crea dos archivos auxiliares)
    db_path = get_db_path()
    for suffix in ("", "-wal", "-shm"):
        Path(str(db_path) + suffix).unlink(missing_ok=True)


@pytest.fixture
def client():
    return TestClient(app)