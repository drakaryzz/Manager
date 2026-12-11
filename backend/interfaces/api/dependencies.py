# backend/interfaces/api/dependencies.py
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.users.user_service import LoginThrottle, UserManager, ensure_default_users
from domain.users.user import User
from infrastructure.config import get_seed_passwords
from infrastructure.database import connect
from infrastructure.repositories.sqlite_device_repository import SqliteDeviceRepository
from infrastructure.repositories.sqlite_user_repository import SqliteUserRepository
from infrastructure.security.tokens import decode_access_token

# auto_error=False: we decide the error ourselves (401 with the right header)
_bearer = HTTPBearer(auto_error=False)

# A single instance for the whole process: it must remember failed attempts between requests
_login_throttle = LoginThrottle()


def get_connection():
    # Se abre una conexión por cada petición
    conn = connect()
    try:
        yield conn
    finally:
        # Al terminar la petición, la conexión se cierra
        conn.close()


def get_device_repository(conn=Depends(get_connection)) -> SqliteDeviceRepository:
    return SqliteDeviceRepository(conn)


def get_user_repository(conn=Depends(get_connection)) -> SqliteUserRepository:
    repo = SqliteUserRepository(conn)
    # If the table is empty, the initial admin and common user are created
    admin_password, user_password = get_seed_passwords()
    ensure_default_users(repo, admin_password, user_password)
    return repo


def get_login_throttle() -> LoginThrottle:
    return _login_throttle


def get_user_manager(repo=Depends(get_user_repository),
                     throttle=Depends(get_login_throttle)) -> UserManager:
    return UserManager(repo, throttle)


def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
                     repo=Depends(get_user_repository)) -> User:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated",
                            headers={"WWW-Authenticate": "Bearer"})
    username = decode_access_token(credentials.credentials)  # 401 if invalid or expired
    # The user is read from the database each time: its current role is what counts
    user = repo.get(username)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token.",
                            headers={"WWW-Authenticate": "Bearer"})
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Administrator privileges required")
    return user