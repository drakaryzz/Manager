import pytest
from fastapi.testclient import TestClient

from interfaces.api.dependencies import reset_repositories
from interfaces.api.main import app


@pytest.fixture(autouse=True)
def clean_state():
    # Every test starts with empty repositories and no company configured
    reset_repositories()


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
