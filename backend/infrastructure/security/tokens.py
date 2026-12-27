from datetime import datetime, timedelta, timezone

import jwt

from domain.errors import AuthenticationError
from infrastructure.config import TOKEN_ALGORITHM, get_token_minutes
from infrastructure.security.key_store import get_secret_key


def create_access_token(username: str, session_id: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": username,
        "jti": session_id,
        "iat": now,
        "exp": now + timedelta(minutes=get_token_minutes()),
    }
    return jwt.encode(payload, get_secret_key(), algorithm=TOKEN_ALGORITHM)


def decode_access_token(token: str) -> tuple[str, str]:
    """Devuelve (usuario, sesión) del token, o lanza AuthenticationError."""
    try:
        # algorithms es fijo a propósito: nunca aceptar el algoritmo que pida el token
        payload = jwt.decode(token, get_secret_key(), algorithms=[TOKEN_ALGORITHM])
    except jwt.PyJWTError:
        raise AuthenticationError("Invalid or expired token.") from None
    username = payload.get("sub")
    session_id = payload.get("jti")
    if not isinstance(username, str) or not username or not isinstance(session_id, str):
        raise AuthenticationError("Invalid or expired token.")
    return username, session_id