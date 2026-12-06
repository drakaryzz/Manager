import pytest
from fastapi.testclient import TestClient

from interfaces.api.dependencies import get_device_repository
from interfaces.api.main import app

client = TestClient(app)

URL = "/devices"  # adjust to the prefix in your main.py


@pytest.fixture(autouse=True)
def fresh_repository():
    # The repository is cached with lru_cache: clear it so each test starts empty
    get_device_repository.cache_clear()


def mechanical(**overrides):
    data = {
        "device_type": "mechanical",
        "id": "ABC12345",
        "hours_per_day": [8, 6, 7],
        "initial_cost_price": 500,
        "classification": "A",
    }
    data.update(overrides)
    return data


def electrical(**overrides):
    data = {
        "device_type": "electrical",
        "id": "ELE12345",
        "hours_per_day": [8, 6, 7],
        "initial_cost_price": 500,
        "consumption_kw_h": 100,
    }
    data.update(overrides)
    return data


# --- Create: happy paths ---

def test_create_mechanical_ok():
    response = client.post(URL, json=mechanical())
    assert response.status_code == 201
    body = response.json()
    assert body["id"] == "ABC12345"
    assert body["type"] == "mechanical"
    # 500 + 0.05 * 21 hours * rate 10
    assert body["final_price"] == pytest.approx(510.5)


def test_create_electrical_ok():
    response = client.post(URL, json=electrical())
    assert response.status_code == 201
    # 500 + 0.06 * 21 hours * 100 kW/h
    assert response.json()["final_price"] == pytest.approx(626.0)


def test_id_is_normalized_to_uppercase():
    response = client.post(URL, json=mechanical(id="abc12345"))
    assert response.status_code == 201
    assert response.json()["id"] == "ABC12345"


# --- Create: errors ---

def test_create_invalid_id():
    assert client.post(URL, json=mechanical(id="123")).status_code == 422


def test_create_cost_too_low():
    assert client.post(URL, json=mechanical(initial_cost_price=50)).status_code == 422


def test_create_hours_out_of_range():
    assert client.post(URL, json=mechanical(hours_per_day=[25])).status_code == 422


def test_create_mechanical_without_classification():
    data = mechanical()
    del data["classification"]
    assert client.post(URL, json=data).status_code == 422


def test_create_invalid_type():
    assert client.post(URL, json=mechanical(device_type="hydraulic")).status_code == 422


def test_create_duplicate():
    client.post(URL, json=mechanical())
    response = client.post(URL, json=mechanical())
    assert response.status_code == 409


# --- Get ---

def test_get_device_ok():
    client.post(URL, json=mechanical())
    response = client.get(f"{URL}/ABC12345")
    assert response.status_code == 200
    assert response.json()["id"] == "ABC12345"


def test_get_device_not_found():
    assert client.get(f"{URL}/ZZZ99999").status_code == 404