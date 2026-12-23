import os
import secrets
from pathlib import Path

# backend/.secret_key (NO se sube a git)
KEY_FILE = Path(__file__).resolve().parents[2] / ".secret_key"


def get_secret_key() -> str:
    # Si la variable de entorno está definida, tiene prioridad
    env_key = os.getenv("MANAGER_SECRET_KEY")
    if env_key:
        return env_key
    try:
        # El modo "x" crea el archivo solo si no existe todavía
        with KEY_FILE.open("x", encoding="utf-8") as file:
            file.write(secrets.token_urlsafe(48))
    except FileExistsError:
        pass  # ya se creó en un arranque anterior
    return KEY_FILE.read_text(encoding="utf-8").strip()