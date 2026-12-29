"""Qué puede hacer cada rol. Para cambiar un permiso, se edita solo este archivo."""

_STAFF = {"devices:read", "technicians:read", "orders:read", "orders:write",
          "maintenance:read", "maintenance:write"}

ROLE_PERMISSIONS = {
    # Usuario común del taller (recepción)
    "user": _STAFF | {"devices:write", "budgets:read"},
    "technician": _STAFF,
    "accountant": {"devices:read", "technicians:read", "orders:read",
                   "budgets:read", "budgets:write", "reports:read"},
}
# El administrador tiene todo lo anterior y además lo exclusivo
ROLE_PERMISSIONS["admin"] = set().union(*ROLE_PERMISSIONS.values()) | {
    "devices:delete", "technicians:write", "users:manage", "audit:read"}


def has_permission(role: str, permission: str) -> bool:
    return permission in ROLE_PERMISSIONS.get(role, set())