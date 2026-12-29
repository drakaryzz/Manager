import sqlite3
from datetime import datetime, timezone

from domain.errors import Conflict
from domain.users.user import User


class SqliteUserRepository:
    def __init__(self, conn):
        self._conn = conn
        self._conn.row_factory = sqlite3.Row
        self._create_table()
        self._migrate_roles()

    def _migrate_roles(self):
        # Las bases antiguas solo aceptan 'admin' y 'user': se copia la tabla
        # a una nueva sin esa limitación, conservando todos los usuarios
        query = "SELECT sql FROM sqlite_master WHERE type='table' AND name='users'"
        if "CHECK (role IN" not in self._conn.execute(query).fetchone()[0]:
            return
        self._conn.execute("BEGIN IMMEDIATE")
        try:
            # Se vuelve a mirar: otra petición pudo haberlo hecho ya
            if "CHECK (role IN" in self._conn.execute(query).fetchone()[0]:
                self._conn.execute("ALTER TABLE users RENAME TO users_old")
                self._create_table(commit=False)
                self._conn.execute(
                    "INSERT INTO users SELECT username, role, password_salt, "
                    "password_hash, created_at FROM users_old")
                self._conn.execute("DROP TABLE users_old")
            self._conn.commit()
        except Exception:
            self._conn.rollback()
            raise

    def _create_table(self, commit=True):
        # COLLATE NOCASE: "Admin" and "admin" are the same user
        # The password is never stored: only its salt and hash
        self._conn.execute(
            "CREATE TABLE IF NOT EXISTS users ("
            "username TEXT PRIMARY KEY COLLATE NOCASE, "
            "role TEXT NOT NULL, "
            "password_salt BLOB NOT NULL, "
            "password_hash BLOB NOT NULL, "
            "created_at TEXT NOT NULL)"
        )
        if commit:
            self._conn.commit()

    def add(self, user):
        try:
            self._conn.execute(
                "INSERT INTO users (username, role, password_salt, password_hash, created_at) "
                "VALUES (?, ?, ?, ?, ?)",
                (
                    user.username,
                    user.role,
                    user.salt,
                    user.password_hash,
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
            self._conn.commit()
        except sqlite3.IntegrityError:
            # The primary key (username) already exists
            self._conn.rollback()
            raise Conflict(f"User {user.username} already exists.") from None

    def update(self, user):
        self._conn.execute(
            "UPDATE users SET role = ?, password_salt = ?, password_hash = ? "
            "WHERE username = ?",
            (user.role, user.salt, user.password_hash, user.username))
        self._conn.commit()

    def delete(self, username):
        self._conn.execute("DELETE FROM users WHERE username = ?", (username,))
        self._conn.commit()

    def get(self, username: str) -> User | None:
        row = self._conn.execute(
            "SELECT * FROM users WHERE username = ?", (username.strip(),)
        ).fetchone()
        return self._to_domain(row) if row else None

    def list_all(self):
        rows = self._conn.execute("SELECT * FROM users ORDER BY username").fetchall()
        return [self._to_domain(row) for row in rows]

    def count(self) -> int:
        return self._conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]

    @staticmethod
    def _to_domain(row):
        return User(row["username"], row["role"], row["password_salt"], row["password_hash"])