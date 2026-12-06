from __future__ import annotations

import hashlib
import hmac
import os

ADMIN = "admin"


def derive_key(password: str, salt: bytes) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100_000)


class User:
    #Stores a HASH of the password with salt, never the plain-text password.

    def __init__(self, name: str, password: str):
        self.name = name
        self.change_password(password)

    def change_password(self, password: str) -> None:
        self._salt = os.urandom(16)
        self._hash = derive_key(password, self._salt)

    def verify_password(self, password: str) -> bool:
        # compare_digest compares in constant time (prevents timing attacks)
        return hmac.compare_digest(self._hash, derive_key(password, self._salt))

    @property
    def is_admin(self) -> bool:
        return self.name == ADMIN
