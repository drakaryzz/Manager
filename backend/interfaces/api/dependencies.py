# backend/interfaces/api/dependencies.py
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.users.user_service import LoginThrottle, UserManager, ensure_default_users
from domain.users.user import User
from infrastructure.config import get_seed_passwords
from infrastructure.database import connect
from infrastructure.repositories.sqlite_device_repository import SqliteDeviceRepository
from infrastructure.repositories.sqlite_session_repository import SqliteSessionRepository
from infrastructure.repositories.sqlite_technician_repository import SqliteTechnicianRepository
from infrastructure.repositories.sqlite_user_repository import SqliteUserRepository
from infrastructure.security.tokens import decode_access_token

# auto_error=False: decidimos el error nosotros (401 con la cabecera correcta)
_bearer = HTTPBearer(auto_error=False)

# Una sola instancia para todo el proceso: debe recordar los intentos fallidos entre peticiones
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


def get_technician_repository(conn=Depends(get_connection)) -> SqliteTechnicianRepository:
    return SqliteTechnicianRepository(conn)


def get_user_repository(conn=Depends(get_connection)) -> SqliteUserRepository:
    repo = SqliteUserRepository(conn)
    # Si la tabla está vacía, se crean el administrador y el usuario común iniciales
    admin_password, user_password = get_seed_passwords()
    ensure_default_users(repo, admin_password, user_password)
    return repo


def get_session_repository(conn=Depends(get_connection)) -> SqliteSessionRepository:
    return SqliteSessionRepository(conn)


def get_login_throttle() -> LoginThrottle:
    return _login_throttle


def get_user_manager(repo=Depends(get_user_repository),
                     throttle=Depends(get_login_throttle)) -> UserManager:
    return UserManager(repo, throttle)


def get_session_id(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
                   sessions=Depends(get_session_repository)) -> tuple[str, str]:
    """(usuario, sesión) de un token válido cuya sesión sigue abierta."""
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated",
                            headers={"WWW-Authenticate": "Bearer"})
    username, session_id = decode_access_token(credentials.credentials)  # 401 si es inválido
    if not sessions.exists(session_id):
        raise HTTPException(status_code=401, detail="Invalid or expired token.",
                            headers={"WWW-Authenticate": "Bearer"})
    return username, session_id


def get_current_user(session=Depends(get_session_id),
                     repo=Depends(get_user_repository)) -> User:
    username, _ = session
    # El usuario se lee de la base de datos cada vez: cuenta su rol actual
    user = repo.get(username)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token.",
                            headers={"WWW-Authenticate": "Bearer"})
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Administrator privileges required")
    return user