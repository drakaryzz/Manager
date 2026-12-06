def test_company_not_configured_blocks_modules(client):
    response = client.get("/inventory/items")
    assert response.status_code == 409


def test_get_company_before_configuring(client):
    assert client.get("/company").status_code == 404


def test_list_company_types(client):
    types = {t["key"]: t["specific_modules"] for t in client.get("/company/types").json()}
    assert types["general"] == []
    assert types["repair_workshop"] == ["workshop_devices"]


def test_general_company_has_only_core_modules(client):
    response = client.put("/company", json={"name": "Acme", "company_type": "general"})
    assert response.status_code == 200
    keys = {m["key"] for m in response.json()["enabled_modules"]}
    assert keys == {"accounting", "human_resources", "fixed_assets",
                    "work_plans", "inventory", "evaluations"}


def test_workshop_company_adds_specific_module(client):
    response = client.put("/company", json={"name": "Taller", "company_type": "repair_workshop"})
    keys = {m["key"] for m in response.json()["enabled_modules"]}
    assert "workshop_devices" in keys and "accounting" in keys


def test_invalid_company_type(client):
    response = client.put("/company", json={"name": "Acme", "company_type": "bakery"})
    assert response.status_code == 422


def test_devices_blocked_for_general_company(general_client):
    assert general_client.get("/devices").status_code == 403


def test_core_module_available_for_general_company(general_client):
    assert general_client.get("/inventory/items").status_code == 200


def test_switching_company_type_enables_devices(general_client):
    assert general_client.get("/devices").status_code == 403
    general_client.put("/company", json={"name": "Acme", "company_type": "repair_workshop"})
    assert general_client.get("/devices").status_code == 200


def test_modules_listing_marks_enabled(general_client):
    modules = {m["key"]: m["enabled"] for m in general_client.get("/company/modules").json()}
    assert modules["accounting"] is True
    assert modules["workshop_devices"] is False
