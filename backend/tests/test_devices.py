from datetime import date

import pytest

URL = "/devices"


@pytest.fixture
def client(client):
    body = client.post("/auth/login",
                       json={"username": "admin", "password": "admin-test-pass"}).json()
    client.headers["Authorization"] = f"Bearer {body['access_token']}"
    for specialty in ("mechanical", "electrical"):   # técnicos 1 y 2
        client.post("/technicians", json={"name": "Ana", "lastName": "Test",
                                          "specialty": specialty, "maxWeeklyHours": 40})
    return client


def mechanical(**overrides):
    data = {"device_type": "mechanical", "id": "ABC12345", "hours_per_day": [8, 6, 7],
            "initial_cost_price": 500, "classification": "A",
            "technician_id": 1}
    data.update(overrides)
    return data


def electrical(**overrides):
    data = {"device_type": "electrical", "id": "ELE12345", "hours_per_day": [8, 6, 7],
            "initial_cost_price": 500, "consumption_kw_h": 100,
            "technician_id": 2}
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


# --- Workshop data (technician, status and dates) ---

def test_default_status_is_under_review(client):
    body = client.post(URL, json=mechanical()).json()
    # No status or delivery date was sent: the defaults are used
    assert body["status"] == "under_review"
    assert body["delivery_date"] is None
    assert body["technician_id"] == 1


def test_intake_date_defaults_to_today(client):
    body = client.post(URL, json=mechanical()).json()
    assert body["intake_date"] == date.today().isoformat()


def test_create_with_explicit_status_and_dates(client):
    data = mechanical(status="delivered", intake_date="2026-12-01", delivery_date="2026-12-05")
    body = client.post(URL, json=data).json()
    assert body["status"] == "delivered"
    assert body["intake_date"] == "2026-12-01"
    assert body["delivery_date"] == "2026-12-05"


def test_invalid_status(client):
    assert client.post(URL, json=mechanical(status="roto")).status_code == 422


def test_delivery_before_intake(client):
    data = mechanical(intake_date="2026-12-05", delivery_date="2026-12-01")
    assert client.post(URL, json=data).status_code == 422


def test_technician_is_required(client):
    data = mechanical()
    del data["technician_id"]
    assert client.post(URL, json=data).status_code == 422


def test_blank_technician_is_rejected(client):
    assert client.post(URL, json=mechanical(technician_id="   ")).status_code == 422


def test_new_fields_are_saved_in_the_database(client):
    # Create with workshop data and read it back: checks the new SQLite columns
    data = mechanical(technician_id=1, status="in_repair", intake_date="2026-12-01")
    client.post(URL, json=data)
    body = client.get(f"{URL}/ABC12345").json()
    assert body["technician_id"] == 1
    assert body["status"] == "in_repair"
    assert body["intake_date"] == "2026-12-01"


# --- PATCH /devices/{id}/status ---

def test_patch_status_advances_one_step(client):
    client.post(URL, json=mechanical())
    response = client.patch(f"{URL}/ABC12345/status", json={"status": "in_repair"})
    assert response.status_code == 200
    assert response.json()["status"] == "in_repair"


def test_patch_status_is_saved_in_the_database(client):
    client.post(URL, json=mechanical())
    client.patch(f"{URL}/ABC12345/status", json={"status": "in_repair"})
    assert client.get(f"{URL}/ABC12345").json()["status"] == "in_repair"


def test_patch_status_repeated_is_rejected(client):
    client.post(URL, json=mechanical())
    client.patch(f"{URL}/ABC12345/status", json={"status": "in_repair"})
    response = client.patch(f"{URL}/ABC12345/status", json={"status": "in_repair"})
    assert response.status_code == 422


def test_patch_status_cannot_skip_a_step(client):
    client.post(URL, json=mechanical())
    response = client.patch(f"{URL}/ABC12345/status", json={"status": "ready_for_pickup"})
    assert response.status_code == 422


def test_patch_status_invalid_value(client):
    client.post(URL, json=mechanical())
    response = client.patch(f"{URL}/ABC12345/status", json={"status": "roto"})
    assert response.status_code == 422


def test_patch_delivered_without_date_is_rejected(client):
    client.post(URL, json=mechanical(status="ready_for_pickup"))
    response = client.patch(f"{URL}/ABC12345/status", json={"status": "delivered"})
    assert response.status_code == 422


def test_patch_delivered_with_date_is_saved(client):
    client.post(URL, json=mechanical(status="ready_for_pickup", intake_date="2026-12-01"))
    response = client.patch(f"{URL}/ABC12345/status",
                            json={"status": "delivered", "delivery_date": "2026-12-05"})
    assert response.status_code == 200
    body = client.get(f"{URL}/ABC12345").json()
    assert body["status"] == "delivered"
    assert body["delivery_date"] == "2026-12-05"


def test_patch_status_device_not_found(client):
    response = client.patch(f"{URL}/ZZZ99999/status", json={"status": "in_repair"})
    assert response.status_code == 404


def test_wrong_specialty_is_rejected(client):
    assert client.post(URL, json=mechanical(technician_id=2)).status_code == 422


def test_unknown_technician_is_rejected(client):
    assert client.post(URL, json=mechanical(technician_id=99)).status_code == 422