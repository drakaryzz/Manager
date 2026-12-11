from datetime import datetime, timedelta, timezone

import jwt

from domain.errors import AuthenticationError
from infrastructure.config import TOKEN_ALGORITHM, get_secret_key, get_token_minutes


def create_access_token(username: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": username,
        "iat": now,
        "exp": now + timedelta(minutes=get_token_minutes()),
    }
    return jwt.encode(payload, get_secret_key(), algorithm=TOKEN_ALGORITHM)


def decode_access_token(token: str) -> str:
    """Returns the username inside the token, or raises AuthenticationError."""
    try:
        # algorithms is fixed on purpose: never accept the algorithm the token asks for
        payload = jwt.decode(token, get_secret_key(), algorithms=[TOKEN_ALGORITHM])
    except jwt.PyJWTError:
        raise AuthenticationError("Invalid or expired token.") from None
    username = payload.get("sub")
    if not isinstance(username, str) or not username:
        raise AuthenticationError("Invalid or expired token.")
    return username