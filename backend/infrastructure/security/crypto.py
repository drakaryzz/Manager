import hashlib
import hmac
import os

_ITERATIONS = 200_000
SALT_SIZE = 16


def generate_salt() -> bytes:
    """Random salt, one per password."""
    return os.urandom(SALT_SIZE)


def derive_key(password: str, salt: bytes) -> bytes:
    """Derive a key from the password with PBKDF2-HMAC-SHA256."""
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, _ITERATIONS)


def verify_key(password: str, salt: bytes, expected_key: bytes) -> bool:
    """Constant-time comparison, so timing does not reveal how close the guess was."""
    return hmac.compare_digest(derive_key(password, salt), expected_key)