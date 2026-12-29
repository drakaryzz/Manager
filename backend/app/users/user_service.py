from __future__ import annotations

import logging
import time

from domain.errors import AuthenticationError, Conflict, NotFound
from domain.users.user import ADMIN_ROLE, USER_ROLE, User, derive_key, validate_role

logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 3           # failed attempts allowed
LOCK_SECONDS = 300         # after 3 failures, 5 minutes locked out
_MAX_TRACKED_NAMES = 10_000

ADMIN_USERNAME = "admin"
USER_USERNAME = "taller"


class LoginThrottle:
    """Counts failed logins per name and locks the name for a while after too many."""

    def __init__(self, clock=time.monotonic):
        self._clock = clock
        self._failures: dict[str, list] = {}   # normalized name -> [failures, locked_until]

    @staticmethod
    def _key(name) -> str:
        # Single rule for comparing names: case-insensitive
        return str(name).strip().lower()

    def check(self, name) -> None:
        state = self._failures.get(self._key(name))
        if state and state[1] > self._clock():
            raise AuthenticationError("Too many failed attempts. Please try again later.")

    def record_failure(self, name) -> None:
        if len(self._failures) > _MAX_TRACKED_NAMES:   # the dict cannot grow without limit
            self._failures.clear()
        state = self._failures.setdefault(self._key(name), [0, 0.0])
        state[0] += 1
        if state[0] >= MAX_ATTEMPTS:
            state[0] = 0
            state[1] = self._clock() + LOCK_SECONDS

    def reset(self, name=None) -> None:
        if name is None:
            self._failures.clear()
        else:
            self._failures.pop(self._key(name), None)


class UserManager:
    def __init__(self, repo, throttle: LoginThrottle):
        self._repo = repo
        self._throttle = throttle

    def authenticate(self, name: str, password: str) -> User:
        self._throttle.check(name)

        user = self._repo.get(name)
        if user is not None:
            if user.verify_password(password):
                self._throttle.reset(name)
                return user
        else:
            # Spend the same computation time even if the user does not exist,
            # so the delay does not reveal whether the name exists.
            derive_key(password, b"0" * 16)

        self._throttle.record_failure(name)
        # The same message for "wrong name" and "wrong password"
        raise AuthenticationError("Incorrect username or password.")

    def create(self, name: str, password: str, role: str = USER_ROLE) -> User:
        user = User.create(name, password, role)   # validates and hashes the password
        self._repo.add(user)                       # raises Conflict if the name already exists
        return user

    def _get(self, name: str) -> User:
        user = self._repo.get(name)
        if user is None:
            raise NotFound("User not found.")
        return user

    def _ensure_other_admin(self, user: User) -> None:
        if user.is_admin and sum(u.is_admin for u in self._repo.list_all()) == 1:
            raise Conflict("The last administrator cannot be removed.")

    def update(self, name: str, role: str | None = None,
               password: str | None = None) -> User:
        user = self._get(name)
        new_role = validate_role(role) if role else user.role
        if new_role != user.role:
            self._ensure_other_admin(user)
        salt, password_hash = user.salt, user.password_hash
        if password:
            changed = User.create(user.username, password, new_role)
            salt, password_hash = changed.salt, changed.password_hash
        updated = User(user.username, new_role, salt, password_hash)
        self._repo.update(updated)
        return updated

    def delete(self, name: str, current_username: str) -> None:
        user = self._get(name)
        if user.username.lower() == current_username.lower():
            raise Conflict("You cannot delete your own user.")
        self._ensure_other_admin(user)
        self._repo.delete(user.username)

    def list_all(self) -> list[User]:
        return self._repo.list_all()


def ensure_default_users(repo, admin_password: str, user_password: str) -> None:
    """If there are no users yet, creates the initial admin and the common user."""
    if repo.count() > 0:
        return
    try:
        repo.add(User.create(ADMIN_USERNAME, admin_password, ADMIN_ROLE))
        repo.add(User.create(USER_USERNAME, user_password, USER_ROLE))
    except Conflict:
        return   # another request created them at the same time
    logger.warning("Initial users created: '%s' (admin) and '%s' (user). "
                   "Change their passwords before a real deployment.",
                   ADMIN_USERNAME, USER_USERNAME)