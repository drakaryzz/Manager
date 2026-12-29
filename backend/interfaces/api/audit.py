"""Auditoría: anota quién intentó cambiar algo, qué, cuándo y el resultado.
Nunca guarda el contenido enviado, para no registrar contraseñas."""
import logging
from datetime import datetime, timezone

from starlette.concurrency import run_in_threadpool

from domain.errors import AuthenticationError
from infrastructure.database import connect
from infrastructure.repositories.table import Table, create_schema
from infrastructure.security.tokens import decode_access_token

logger = logging.getLogger(__name__)


def _save(entry: dict) -> None:
    conn = connect()
    try:
        create_schema(conn)
        Table(conn, "audit_log").add(entry)
    finally:
        conn.close()


async def audit_middleware(request, call_next):
    response = await call_next(request)
    if request.method in ("POST", "PUT", "PATCH", "DELETE"):
        token = request.headers.get("authorization", "").partition(" ")[2]
        try:
            username = decode_access_token(token) if token else None
        except AuthenticationError:
            username = None
        try:
            await run_in_threadpool(_save, {
                "username": username, "method": request.method,
                "path": request.url.path, "status_code": response.status_code,
                "created_at": datetime.now(timezone.utc).isoformat()})
        except Exception:
            # Un fallo al auditar no debe romper una operación ya realizada
            logger.exception("Could not write the audit log")
    return response