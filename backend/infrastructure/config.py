import functools
import logging
import os
import secrets

logger = logging.getLogger(__name__)

# Development defaults for the two initial users. Change them with environment variables.
DEFAULT_ADMIN_PASSWORD = "admin123"
DEFAULT_USER_PASSWORD = "taller123"

TOKEN_ALGORITHM = "HS256"


@functools.lru_cache(maxsize=1)
def get_secret_key() -> str:
    """Key used to sign the access tokens."""
    key = os.getenv("MANAGER_SECRET_KEY")
    if key:
        return key
    # Without a configured key, a random one is used: tokens stop working when the server restarts
    logger.warning("MANAGER_SECRET_KEY is not set: using a random key for this run.")
    return secrets.token_urlsafe(32)


def get_token_minutes() -> int:
    return int(os.getenv("MANAGER_TOKEN_MINUTES", "60"))


def get_seed_passwords() -> tuple[str, str]:
    """Passwords of the initial admin and common user (admin first)."""
    return (
        os.getenv("MANAGER_ADMIN_PASSWORD", DEFAULT_ADMIN_PASSWORD),
        os.getenv("MANAGER_USER_PASSWORD", DEFAULT_USER_PASSWORD),
    )