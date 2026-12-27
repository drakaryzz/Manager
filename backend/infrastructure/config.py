import os

# Contraseñas de desarrollo de los dos usuarios iniciales. Se cambian con variables de entorno.
DEFAULT_ADMIN_PASSWORD = "admin123"
DEFAULT_USER_PASSWORD = "taller123"

TOKEN_ALGORITHM = "HS256"


def get_token_minutes() -> int:
    return int(os.getenv("MANAGER_TOKEN_MINUTES", "60"))


def get_seed_passwords() -> tuple[str, str]:
    """Contraseñas iniciales del administrador y del usuario común (primero la del administrador)."""
    return (
        os.getenv("MANAGER_ADMIN_PASSWORD", DEFAULT_ADMIN_PASSWORD),
        os.getenv("MANAGER_USER_PASSWORD", DEFAULT_USER_PASSWORD),
    )