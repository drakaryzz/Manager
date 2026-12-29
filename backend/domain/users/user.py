from __future__ import annotations

import hashlib
import hmac
import os
import re

from domain.errors import ValidationError

ADMIN_ROLE = "admin"
USER_ROLE = "user"
ROLES = (ADMIN_ROLE, USER_ROLE, "technician", "accountant")

MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 128   # avoids hashing absurdly long inputs
_NAME_PATTERN = re.compile(r"[A-Za-z0-9_.-]{3,20}")
_ITERATIONS = 200_000
_SALT_SIZE = 16


def derive_key(password: str, salt: bytes) -> bytes:
    """Derive a key from the password with PBKDF2-HMAC-SHA256."""
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, _ITERATIONS)


def validate_username(name) -> str:
    if not isinstance(name, str) or not _NAME_PATTERN.fullmatch(name.strip()):
        raise ValidationError(
            "The username must be 3 to 20 characters long (letters, digits, _ . -) with no spaces.")
    return name.strip()


def validate_password(password) -> str:
    if (not isinstance(password, str)
            or not (MIN_PASSWORD_LENGTH <= len(password) <= MAX_PASSWORD_LENGTH)):
        raise ValidationError(
            f"The password must be between {MIN_PASSWORD_LENGTH} and {MAX_PASSWORD_LENGTH} characters long.")
    return password


def validate_role(role) -> str:
    if role not in ROLES:
        raise ValidationError(f"Role must be one of: {', '.join(ROLES)}.")
    return role


class User:
    """Stores a HASH of the password with salt, never the plain-text password."""

    def __init__(self, username: str, role: str, salt: bytes, password_hash: bytes):
        # Rebuilds a user from stored data (for example, from the database)
        self.username = username
        self.role = role
        self._salt = salt
        self._hash = password_hash
        

    @classmethod
    def create(cls, username: str, password: str, role: str = USER_ROLE) -> User:
        """Validates the data and builds a NEW user with its password hashed."""
        username = validate_username(username)
        validate_password(password)
        role = validate_role(role)
        salt = os.urandom(_SALT_SIZE)
        return cls(username, role, salt, derive_key(password, salt))

    @property
    def salt(self) -> bytes:
        return self._salt

    @property
    def password_hash(self) -> bytes:
        return self._hash

    @property
    def is_admin(self) -> bool:
        return self.role == ADMIN_ROLE

    def verify_password(self, password: str) -> bool:
        # compare_digest compares in constant time (prevents timing attacks)
        return hmac.compare_digest(self._hash, derive_key(password, self._salt))