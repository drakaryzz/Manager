import time


class SqliteSessionRepository:
    """Sesiones abiertas. Un token solo vale mientras su sesión siga aquí."""

    def __init__(self, conn):
        self._conn = conn
        self._conn.execute(
            "CREATE TABLE IF NOT EXISTS sessions ("
            "id TEXT PRIMARY KEY, "
            "username TEXT NOT NULL COLLATE NOCASE, "
            "expires_at REAL NOT NULL)"
        )
        self._conn.commit()

    def add(self, session_id, username, minutes):
        now = time.time()
        # De paso, se borran las sesiones vencidas
        self._conn.execute("DELETE FROM sessions WHERE expires_at < ?", (now,))
        self._conn.execute("INSERT INTO sessions VALUES (?, ?, ?)",
                           (session_id, username, now + minutes * 60))
        self._conn.commit()

    def exists(self, session_id):
        row = self._conn.execute(
            "SELECT 1 FROM sessions WHERE id = ?", (session_id,)).fetchone()
        return row is not None

    def delete(self, session_id):
        self._conn.execute("DELETE FROM sessions WHERE id = ?", (session_id,))
        self._conn.commit()

    def delete_user(self, username):
        self._conn.execute("DELETE FROM sessions WHERE username = ?", (username,))
        self._conn.commit()