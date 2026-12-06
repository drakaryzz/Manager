import pytest

URL = "/devices"


@pytest.fixture
def client(workshop_client):
    # Devices are a workshop-specific module: the company must be a repair workshop
    return workshop_client


def mechanical(**overrides):
    data = {"device_type": "mechanical", "id": "ABC12345", "hours_per_day": [8, 6, 7],
            "initial_cost_price": 500, "classification": "A"}
    data.update(overrides)
    return data


def electrical(**overrides):
    data = {"device_type": "electrical", "id": "ELE12345", "hours_per_day": [8, 6, 7],
            "initial_cost_price": 500, "consumption_kw_h": 100}
    data.update(overrides)
    return data


def test_create_mechanical_ok(client):
    response = client.post(URL, json=mechanical())
    assert response.status_code == 201
    body = response.json()
    assert body["id"] == "ABC12345"
    assert body["type"] == "mechanical"
    assert body["final_price"] == pytest.approx(510.5)  # 500 + 0.05 * 21 * rate 10


def test_create_electrical_ok(client):
    response = client.post(URL, json=electrical())
    assert response.status_code == 201
    assert response.json()["final_price"] == pytest.approx(626.0)  # 500 + 0.06 * 21 * 100


def test_id_is_normalized_to_uppercase(client):
    response = client.post(URL, json=mechanical(id="abc12345"))
    assert response.status_code == 201
    assert response.json()["id"] == "ABC12345"


def test_create_invalid_id(client):
    assert client.post(URL, json=mechanical(id="123")).status_code == 422


def test_create_cost_too_low(client):
    assert client.post(URL, json=mechanical(initial_cost_price=50)).status_code == 422


def test_create_hours_out_of_range(client):
    assert client.post(URL, json=mechanical(hours_per_day=[25])).status_code == 422


def test_create_mechanical_without_classification(client):
    data = mechanical()
    del data["classification"]
    assert client.post(URL, json=data).status_code == 422


def test_create_invalid_type(client):
    assert client.post(URL, json=mechanical(device_type="hydraulic")).status_code == 422


def test_create_duplicate(client):
    client.post(URL, json=mechanical())
    assert client.post(URL, json=mechanical()).status_code == 409


def test_get_device_ok(client):
    client.post(URL, json=mechanical())
    response = client.get(f"{URL}/ABC12345")
    assert response.status_code == 200
    assert response.json()["id"] == "ABC12345"


def test_get_device_not_found(client):
    assert client.get(f"{URL}/ZZZ99999").status_code == 404


def test_list_devices(client):
    client.post(URL, json=mechanical())
    client.post(URL, json=electrical())
    response = client.get(URL)
    assert response.status_code == 200
    assert len(response.json()) == 2
