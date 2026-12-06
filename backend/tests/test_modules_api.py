import pytest


def test_accounting_flow(general_client):
    c = general_client
    assert c.post("/accounting/accounts", json={"code": "101", "name": "Cash", "account_type": "asset"}).status_code == 201
    assert c.post("/accounting/accounts", json={"code": "401", "name": "Sales", "account_type": "income"}).status_code == 201
    assert c.post("/accounting/accounts", json={"code": "101", "name": "Dup", "account_type": "asset"}).status_code == 409

    entry = {"entry_date": "2026-12-01", "description": "Cash sale", "lines": [
        {"account_code": "101", "debit": 100}, {"account_code": "401", "credit": 100}]}
    assert c.post("/accounting/entries", json=entry).status_code == 201

    rows = {r["code"]: r for r in c.get("/accounting/trial-balance").json()}
    assert rows["101"]["balance"] == pytest.approx(100)
    assert rows["401"]["balance"] == pytest.approx(100)


def test_unbalanced_entry_rejected(general_client):
    c = general_client
    c.post("/accounting/accounts", json={"code": "101", "name": "Cash", "account_type": "asset"})
    c.post("/accounting/accounts", json={"code": "401", "name": "Sales", "account_type": "income"})
    entry = {"entry_date": "2026-12-01", "description": "Bad", "lines": [
        {"account_code": "101", "debit": 100}, {"account_code": "401", "credit": 90}]}
    assert c.post("/accounting/entries", json=entry).status_code == 422


def test_entry_with_unknown_account_rejected(general_client):
    entry = {"entry_date": "2026-12-01", "description": "Bad", "lines": [
        {"account_code": "999", "debit": 10}, {"account_code": "998", "credit": 10}]}
    assert general_client.post("/accounting/entries", json=entry).status_code == 422


def create_employee(client):
    response = client.post("/human-resources/employees", json={
        "full_name": "Ana Perez", "position": "Technician", "department": "Workshop",
        "hire_date": "2026-01-15", "monthly_salary": 1500})
    assert response.status_code == 201
    return response.json()["id"]


def test_employee_flow(general_client):
    employee_id = create_employee(general_client)
    assert general_client.get(f"/human-resources/employees/{employee_id}").status_code == 200
    response = general_client.post(f"/human-resources/employees/{employee_id}/deactivate")
    assert response.json()["active"] is False
    assert general_client.get("/human-resources/employees/nope").status_code == 404


def test_fixed_asset_depreciation(general_client):
    response = general_client.post("/fixed-assets", json={
        "name": "Lathe", "acquisition_cost": 1000, "acquisition_date": "2020-01-01",
        "useful_life_years": 10, "residual_value": 0})
    asset_id = response.json()["id"]
    assert response.json()["annual_depreciation"] == pytest.approx(100)
    value = general_client.get(f"/fixed-assets/{asset_id}/book-value?as_of=2050-01-01").json()
    assert value["book_value"] == pytest.approx(0)  # fully depreciated


def test_work_plan_progress(general_client):
    employee_id = create_employee(general_client)
    response = general_client.post("/work-plans", json={
        "title": "Q1 plan", "start_date": "2026-01-01", "end_date": "2026-03-31",
        "tasks": [{"description": "Task A", "responsible_id": employee_id},
                  {"description": "Task B"}]})
    assert response.status_code == 201
    plan_id = response.json()["id"]
    done = general_client.post(f"/work-plans/{plan_id}/tasks/0/complete").json()
    assert done["progress_percent"] == pytest.approx(50)


def test_work_plan_unknown_responsible(general_client):
    response = general_client.post("/work-plans", json={
        "title": "Plan", "start_date": "2026-01-01", "end_date": "2026-03-31",
        "tasks": [{"description": "Task", "responsible_id": "ghost"}]})
    assert response.status_code == 422


def test_inventory_movements(general_client):
    c = general_client
    assert c.post("/inventory/items", json={"sku": "bolt-1", "name": "Bolt", "unit": "pcs", "min_stock": 5}).status_code == 201
    assert c.post("/inventory/items/BOLT-1/movements", json={"movement_type": "in", "quantity": 10}).json()["quantity"] == 10
    assert c.post("/inventory/items/BOLT-1/movements", json={"movement_type": "out", "quantity": 20}).status_code == 422
    low = c.post("/inventory/items/BOLT-1/movements", json={"movement_type": "out", "quantity": 6}).json()
    assert low["is_low_stock"] is True
    assert len(c.get("/inventory/items?low_stock=true").json()) == 1


def test_evaluation_flow(general_client):
    employee_id = create_employee(general_client)
    response = general_client.post("/evaluations", json={
        "employee_id": employee_id, "period": "2026-Q4",
        "scores": {"quality": 5, "teamwork": 4}})
    assert response.status_code == 201
    assert response.json()["rating"] == "excellent"
    assert general_client.post("/evaluations", json={
        "employee_id": "ghost", "period": "2026-Q4", "scores": {"quality": 5}}).status_code == 404
    assert general_client.post("/evaluations", json={
        "employee_id": employee_id, "period": "2026-Q4", "scores": {"quality": 9}}).status_code == 422
