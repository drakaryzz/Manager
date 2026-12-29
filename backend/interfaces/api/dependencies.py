# backend/interfaces/api/dependencies.py
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.accounting.accounting_service import AccountingService
from app.devices.device_service import DeviceService
from app.maintenance.maintenance_service import MaintenanceService
from app.reports.report_service import ReportService
from app.technicians.technician_service import TechnicianService
from app.work_orders.work_order_service import WorkOrderService
from app.users.user_service import LoginThrottle, UserManager, ensure_default_users
from domain.users.permissions import ROLE_PERMISSIONS, has_permission
from domain.users.user import User
from infrastructure.config import get_seed_passwords
from infrastructure.database import connect
from infrastructure.repositories.sqlite_device_repository import SqliteDeviceRepository
from infrastructure.repositories.sqlite_technician_repository import SqliteTechnicianRepository
from infrastructure.repositories.sqlite_user_repository import SqliteUserRepository
from infrastructure.repositories.table import Table, create_schema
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
    username = decode_access_token(credentials.credentials)  # 401 si es inválido o expiró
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


def require_permission(permission: str):
    """Deja pasar solo a los roles que tengan ese permiso."""
    def check(user: User = Depends(get_current_user)) -> User:
        if not has_permission(user.role, permission):
            raise HTTPException(status_code=403, detail="Permission denied")
        return user
    return check


def get_tables(conn=Depends(get_connection)):
    create_schema(conn)
    names = ("work_orders", "budgets", "transactions", "evaluations",
             "maintenance", "audit_log")
    return {name: Table(conn, name) for name in names}


def get_device_service(devices=Depends(get_device_repository), t=Depends(get_tables)):
    return DeviceService(devices, t["work_orders"], t["evaluations"], t["maintenance"])


def get_technician_service(technicians=Depends(get_technician_repository),
                           devices=Depends(get_device_repository),
                           t=Depends(get_tables)):
    return TechnicianService(technicians, devices, t["work_orders"], t["evaluations"])


def get_work_order_service(devices=Depends(get_device_repository),
                           technicians=Depends(get_technician_repository),
                           t=Depends(get_tables)):
    return WorkOrderService(t["work_orders"], devices, technicians)


def get_accounting_service(t=Depends(get_tables)):
    return AccountingService(t["budgets"], t["transactions"], t["work_orders"])


def get_maintenance_service(devices=Depends(get_device_repository),
                            technicians=Depends(get_technician_repository),
                            t=Depends(get_tables)):
    return MaintenanceService(t["evaluations"], t["maintenance"], devices, technicians)


def get_report_service(devices=Depends(get_device_repository),
                       technicians=Depends(get_technician_repository),
                       t=Depends(get_tables),
                       accounting=Depends(get_accounting_service),
                       maintenance=Depends(get_maintenance_service)):
    return ReportService(devices, technicians, t["work_orders"], accounting, maintenance)