import os

TOKEN_ALGORITHM = "HS256"


def get_token_minutes() -> int:
    return int(os.getenv("MANAGER_TOKEN_MINUTES", "60"))


def get_seed_passwords() -> tuple[str | None, str | None]:
    """Contraseñas iniciales (administrador, usuario común). No tienen valor por defecto."""
    return os.getenv("MANAGER_ADMIN_PASSWORD"), os.getenv("MANAGER_USER_PASSWORD")