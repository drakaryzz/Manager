from datetime import date  

import pytest

URL = "/devices"


def mechanical(**overrides):
    data = {"device_type": "mechanical", "id": "ABC12345", "hours_per_day": [8, 6, 7],
            "initial_cost_price": 500, "classification": "A",
            "technician_id": "T001"}  
    data.update(overrides)
    return data


def electrical(**overrides):
    data = {"device_type": "electrical", "id": "ELE12345", "hours_per_day": [8, 6, 7],
            "initial_cost_price": 500, "consumption_kw_h": 100,
            "technician_id": "T001"}  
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


# --- NUEVO: datos del taller (técnico, estado y fechas) ---

def test_default_status_is_under_review(client):
    body = client.post(URL, json=mechanical()).json()
    # No se envió estado ni fecha de entrega: se usan los valores por defecto
    assert body["status"] == "under_review"
    assert body["delivery_date"] is None
    assert body["technician_id"] == "T001"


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
    # Se crea con datos del taller y se vuelve a leer: comprueba las columnas nuevas de SQLite
    data = mechanical(technician_id="T007", status="in_repair", intake_date="2026-12-01")
    client.post(URL, json=data)
    body = client.get(f"{URL}/ABC12345").json()
    assert body["technician_id"] == "T007"
    assert body["status"] == "in_repair"
    assert body["intake_date"] == "2026-12-01"