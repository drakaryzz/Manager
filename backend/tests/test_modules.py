import sqlite3
from datetime import date, timedelta

from infrastructure.repositories.sqlite_user_repository import SqliteUserRepository

DEVICE = {"device_type": "mechanical", "id": "MEC00001", "hours_per_day": [8],
          "initial_cost_price": 500, "classification": "A",
          "technician_id": "TEC00001"}
TECH = {"name": "Ana", "lastName": "Ruiz", "specialty": "mechanical",
        "maxWeeklyHours": 40}


def setup_order(admin):
    assert admin.post("/technicians", json=TECH).status_code == 201
    assert admin.post("/devices", json=DEVICE).status_code == 201
    response = admin.post("/work-orders", json={
        "device_id": "mec00001", "technician_id": 1, "description": "Ruido"})
    assert response.status_code == 201
    return response.json()["id"]


def test_permissions(client, admin, staff):
    assert client.get("/devices").status_code == 401
    assert staff.get("/devices").status_code == 200
    assert staff.post("/technicians", json=TECH).status_code == 403
    assert staff.delete("/devices/MEC00001").status_code == 403
    assert staff.get("/audit").status_code == 403
    assert "devices:read" in staff.get("/auth/permissions").json()


def test_user_management(admin):
    data = {"username": "conta", "password": "clave-segura", "role": "accountant"}
    assert admin.post("/users", json=data).status_code == 201
    assert admin.patch("/users/conta", json={"role": "user"}).json()["role"] == "user"
    assert admin.delete("/users/admin").status_code == 409
    assert admin.patch("/users/admin", json={"role": "user"}).status_code == 409
    assert admin.delete("/users/conta").status_code == 204
    assert admin.delete("/users/conta").status_code == 404


def test_work_order_flow_and_history_protection(admin):
    order = setup_order(admin)
    url = f"/work-orders/{order}/status"
    assert admin.patch(url, json={"status": "completed"}).status_code == 422
    assert admin.patch(url, json={"status": "in_progress"}).status_code == 200
    assert admin.patch(url, json={"status": "completed"}).json()["closed_at"]
    assert admin.delete("/devices/MEC00001").status_code == 409
    assert admin.delete("/technicians/1").status_code == 409


def test_budget_and_accounting(admin):
    order = setup_order(admin)
    data = {"work_order_id": order, "labor_hours": 2, "hourly_rate": 10.5,
            "parts_cost": 4}
    first = admin.post("/budgets", json=data).json()
    second = admin.post("/budgets", json=data).json()
    assert first["total"] == 25
    pay = {"kind": "income", "amount": 20, "concept": "Anticipo",
           "budget_id": first["id"]}
    assert admin.post("/accounting/transactions", json=pay).status_code == 422
    approve = {"status": "approved"}
    assert admin.patch(f"/budgets/{first['id']}", json=approve).status_code == 200
    assert admin.patch(f"/budgets/{second['id']}", json=approve).status_code == 409
    assert admin.post("/accounting/transactions", json=pay).status_code == 201
    assert admin.post("/accounting/transactions", json=pay).status_code == 422
    admin.post("/accounting/transactions", json={
        "kind": "expense", "amount": 5, "concept": "Repuesto"})
    assert admin.get("/accounting/summary").json() == {
        "income": 20, "expense": 5, "balance": 15}


def test_maintenance_report_and_audit(admin):
    setup_order(admin)
    assert admin.post("/evaluations", json={
        "device_id": "MEC00001", "technician_id": 1, "condition": "fair",
        "diagnosis": "Desgaste"}).status_code == 201
    plan = {"device_id": "MEC00001", "description": "Engrase",
            "scheduled_date": str(date.today() + timedelta(days=7))}
    item = admin.post("/maintenance", json=plan).json()
    assert admin.get("/reports/summary").json()["pending_maintenance"] == 1
    url = f"/maintenance/{item['id']}/complete"
    assert admin.patch(url).status_code == 200
    assert admin.patch(url).status_code == 409
    entry = admin.get("/audit?limit=1").json()[0]
    assert (entry["username"], entry["status_code"]) == ("admin", 409)


def test_old_users_table_is_migrated(tmp_path):
    conn = sqlite3.connect(tmp_path / "old.db")
    conn.execute("CREATE TABLE users (username TEXT PRIMARY KEY COLLATE NOCASE, "
                 "role TEXT NOT NULL CHECK (role IN ('admin', 'user')), "
                 "password_salt BLOB NOT NULL, password_hash BLOB NOT NULL, "
                 "created_at TEXT NOT NULL)")
    conn.execute("INSERT INTO users VALUES ('ana', 'admin', x'00', x'01', 'hoy')")
    conn.commit()
    repo = SqliteUserRepository(conn)
    ana = repo.get("ana")
    assert ana is not None
    assert ana.is_admin
    conn.execute("UPDATE users SET role = 'accountant'")
    ana = repo.get("ana")
    assert ana is not None
    assert ana.role == "accountant"