ADMIN = {"username": "admin", "password": "admin-test-pass"}
COMMON = {"username": "taller", "password": "user-test-pass"}


def login(client, creds):
    return client.post("/auth/login", json=creds)


def auth_header(client, creds):
    token = login(client, creds).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


# --- Initial users and login ---

def test_login_admin_ok(client):
    response = login(client, ADMIN)
    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"] == {"username": "admin", "role": "admin"}


def test_login_common_user_ok(client):
    response = login(client, COMMON)
    assert response.status_code == 200
    assert response.json()["user"] == {"username": "taller", "role": "user"}


def test_login_username_is_case_insensitive(client):
    assert login(client, {"username": "ADMIN", "password": ADMIN["password"]}).status_code == 200


def test_login_wrong_password(client):
    response = login(client, {"username": "admin", "password": "incorrecta"})
    assert response.status_code == 401


def test_login_unknown_user(client):
    response = login(client, {"username": "nadie", "password": "lo-que-sea-123"})
    assert response.status_code == 401


def test_wrong_user_and_wrong_password_give_the_same_message(client):
    # The API must not reveal whether a username exists
    a = login(client, {"username": "admin", "password": "incorrecta"}).json()
    b = login(client, {"username": "nadie", "password": "incorrecta"}).json()
    assert a == b


def test_login_is_locked_after_three_failures(client):
    for _ in range(3):
        login(client, {"username": "admin", "password": "incorrecta"})
    # Even with the right password the account is locked for a while
    assert login(client, ADMIN).status_code == 401


def test_login_missing_fields(client):
    assert client.post("/auth/login", json={"username": "admin"}).status_code == 422


# --- Current session ---

def test_me_returns_current_user(client):
    response = client.get("/auth/me", headers=auth_header(client, COMMON))
    assert response.status_code == 200
    assert response.json() == {"username": "taller", "role": "user"}


def test_me_without_token(client):
    assert client.get("/auth/me").status_code == 401


def test_me_with_invalid_token(client):
    response = client.get("/auth/me", headers={"Authorization": "Bearer basura"})
    assert response.status_code == 401


# --- Create users ---

NEW_USER = {"username": "maria", "password": "clave-segura-1", "role": "user"}


def test_admin_creates_user_and_it_can_login(client):
    response = client.post("/users", json=NEW_USER, headers=auth_header(client, ADMIN))
    assert response.status_code == 201
    assert response.json() == {"username": "maria", "role": "user"}
    assert login(client, NEW_USER).status_code == 200


def test_admin_creates_another_admin(client):
    data = {**NEW_USER, "role": "admin"}
    client.post("/users", json=data, headers=auth_header(client, ADMIN))
    assert login(client, data).json()["user"]["role"] == "admin"


def test_role_defaults_to_user(client):
    data = {"username": "maria", "password": "clave-segura-1"}
    response = client.post("/users", json=data, headers=auth_header(client, ADMIN))
    assert response.json()["role"] == "user"


def test_common_user_cannot_create_users(client):
    response = client.post("/users", json=NEW_USER, headers=auth_header(client, COMMON))
    assert response.status_code == 403


def test_create_user_without_token(client):
    assert client.post("/users", json=NEW_USER).status_code == 401


def test_create_duplicate_user(client):
    headers = auth_header(client, ADMIN)
    client.post("/users", json=NEW_USER, headers=headers)
    assert client.post("/users", json=NEW_USER, headers=headers).status_code == 409


def test_create_duplicate_ignoring_case(client):
    headers = auth_header(client, ADMIN)
    data = {**NEW_USER, "username": "ADMIN"}
    assert client.post("/users", json=data, headers=headers).status_code == 409


def test_create_user_with_invalid_name(client):
    data = {**NEW_USER, "username": "a b"}
    response = client.post("/users", json=data, headers=auth_header(client, ADMIN))
    assert response.status_code == 422


def test_create_user_with_short_password(client):
    data = {**NEW_USER, "password": "123"}
    response = client.post("/users", json=data, headers=auth_header(client, ADMIN))
    assert response.status_code == 422


def test_create_user_with_invalid_role(client):
    data = {**NEW_USER, "role": "superman"}
    response = client.post("/users", json=data, headers=auth_header(client, ADMIN))
    assert response.status_code == 422


# --- List users ---

def test_admin_lists_users_without_passwords(client):
    response = client.get("/users", headers=auth_header(client, ADMIN))
    assert response.status_code == 200
    users = response.json()
    assert {u["username"] for u in users} == {"admin", "taller"}
    assert all(set(u) == {"username", "role"} for u in users)


def test_common_user_cannot_list_users(client):
    assert client.get("/users", headers=auth_header(client, COMMON)).status_code == 403