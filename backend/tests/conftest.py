import os
import tempfile
from pathlib import Path

# Los tests usan su propia base de datos temporal, nunca la real.
# Debe definirse ANTES de importar la app.
os.environ["MANAGER_DB_PATH"] = os.path.join(tempfile.mkdtemp(), "test.db")

import pytest
from fastapi.testclient import TestClient

from infrastructure.database import get_db_path
from interfaces.api.dependencies import reset_repositories
from interfaces.api.main import app


@pytest.fixture(autouse=True)
def clean_state():
    # Cada test empieza con los repositorios en memoria vacíos...
    reset_repositories()
    # ...y con la base de datos borrada (el modo WAL crea dos archivos auxiliares)
    db_path = get_db_path()
    for suffix in ("", "-wal", "-shm"):
        Path(str(db_path) + suffix).unlink(missing_ok=True)


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def general_client(client):
    client.put("/company", json={"name": "Acme", "company_type": "general"})
    return client


@pytest.fixture
def workshop_client(client):
    client.put("/company", json={"name": "Taller Central", "company_type": "repair_workshop"})
    return client