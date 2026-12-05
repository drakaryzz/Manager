from __future__ import annotations

import re
import time

from backend.infrastructure.security.crypto import derive_key
from backend.domain.errors import Conflict, AuthenticationError, ValidationError, NotFound
from backend.domain.users.user import ADMIN, User

MAX_ATTEMPTS = 3           # same as in TVentanaLogin
LOCK_SECONDS = 300         # after 3 failures, 5 minutes locked out
_NAME_PATTERN = re.compile(r"[A-Za-z0-9_.-]{3,20}")


class UserManager:
    def __init__(self, clock=time.monotonic):
        self._clock = clock
        self._users: list[User] = []
        self._failures: dict[str, list] = {}   # normalized name -> [failures, locked_until]
        # Initial users (change these passwords before real deployment)
        self.add("admin", "admin")
        self.add("taller", "prueba")

    @staticmethod
    def _key(name) -> str:
        # Single rule for comparing names: case-insensitive
        return str(name).strip().lower()

    # ---------- authentication ----------
    def authenticate(self, name: str, password: str) -> User:
        now = self._clock()
        key = self._key(name)
        state = self._failures.get(key)
        if state and state[1] > now:
            raise AuthenticationError("Too many failed attempts. Please try again later.")

        user = self._find(name)
        if user is not None:
            is_valid = user.verify_password(password)
        else:
            # Spend the same computation time even if the user does not exist,
            # so the delay does not reveal whether the name exists.
            derive_key(password, b"0" * 16)
            is_valid = False

        if is_valid:
            self._failures.pop(key, None)
            return user

        if len(self._failures) > 10_000:   # cap so the dict cannot grow without limit
            self._failures.clear()
        state = self._failures.setdefault(key, [0, 0.0])
        state[0] += 1
        if state[0] >= MAX_ATTEMPTS:
            state[0] = 0
            state[1] = now + LOCK_SECONDS
        raise AuthenticationError("Incorrect username or password.")

    # ---------- CRUD ----------
    def list_all(self) -> list[User]:
        return list(self._users)

    def contains(self, user: User) -> bool:
        return any(u is user for u in self._users)

    def _find(self, name: str):
        key = self._key(name)
        return next((u for u in self._users if u.name.lower() == key), None)

    @staticmethod
    def _validate_name(name) -> None:
        if not isinstance(name, str) or not _NAME_PATTERN.fullmatch(name):
            raise ValidationError(
                "The username must be 3 to 20 characters long (letters, digits, _ . -) with no spaces.")

    @staticmethod
    def _validate_password(password) -> None:
        if not isinstance(password, str) or len(password) < 4:
            raise ValidationError("The password must be at least 4 characters long.")

    def add(self, name: str, password: str) -> User:
        self._validate_name(name)
        self._validate_password(password)
        if self._find(name):
            raise Conflict(f"User {name} already exists.")
        user = User(name, password)
        self._users.append(user)
        return user

    def update(self, current_name: str, new_name: str, new_password: str = "") -> User:
        """If new_password is empty the current one is kept. admin cannot change its name."""
        u = self._find(current_name)
        if u is None:
            raise NotFound(f"User {current_name} does not exist.")
        if u.is_admin and new_name != ADMIN:
            raise ValidationError("The admin user's name cannot be changed.")
        self._validate_name(new_name)
        password_changes = bool(new_password)
        if password_changes:
            self._validate_password(new_password)
        other = self._find(new_name)
        if other is not None and other is not u:
            raise Conflict(f"User {new_name} already exists.")
        old_key = self._key(u.name)
        u.name = new_name
        if self._key(new_name) != old_key:
            # Failed attempts / lockout belonged to the old name
            self._failures.pop(old_key, None)
        if password_changes:
            u.change_password(new_password)
        return u

    def delete(self, name: str) -> None:
        u = self._find(name)
        if u is None:
            raise NotFound(f"User {name} does not exist.")
        if u.is_admin:
            raise ValidationError("The admin user cannot be deleted.")
        self._users.remove(u)
        self._failures.pop(self._key(u.name), None)
