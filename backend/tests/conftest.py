import os
import tempfile
from pathlib import Path

# Los tests usan su propia base de datos temporal, nunca la real.
# Debe definirse ANTES de importar la app.
os.environ["MANAGER_DB_PATH"] = os.path.join(tempfile.mkdtemp(), "test.db")
# Claves y contraseñas fijas para los tests
os.environ["MANAGER_SECRET_KEY"] = "test-secret-key-only-for-tests-0123456789"
os.environ["MANAGER_ADMIN_PASSWORD"] = "admin-test-pass"
os.environ["MANAGER_USER_PASSWORD"] = "user-test-pass"

import pytest
from fastapi.testclient import TestClient

from infrastructure.database import get_db_path
from interfaces.api.dependencies import get_login_throttle
from interfaces.api.main import app


@pytest.fixture(autouse=True)
def clean_state():
    # Cada test empieza con la base de datos borrada (WAL crea dos archivos auxiliares)
    db_path = get_db_path()
    for suffix in ("", "-wal", "-shm"):
        Path(str(db_path) + suffix).unlink(missing_ok=True)
    # ...y con los intentos fallidos de login a cero
    get_login_throttle().reset()


@pytest.fixture
def client():
    return TestClient(app)


def _login(username, password):
    client = TestClient(app)
    token = client.post("/auth/login", json={
        "username": username, "password": password}).json()["access_token"]
    client.headers["Authorization"] = f"Bearer {token}"
    return client


@pytest.fixture
def admin():
    """Cliente con la sesión del administrador ya iniciada."""
    return _login("admin", "admin-test-pass")


@pytest.fixture
def staff():
    """Cliente con la sesión del usuario común."""
    return _login("taller", "user-test-pass")