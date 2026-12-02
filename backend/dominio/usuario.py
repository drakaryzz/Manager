

import hashlib


Admin = "admin"
Max_Intentos = 3
BLOQUEO_SEGUNDOS = 300
_ITERACIONES = 200_000
_PATRON_NOMBRE = r"^[a-zA-Z0-9_]{3,20}$"

def derivar(clave: str, sal: bytes) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", clave.encode("utf-8"), sal, _ITERACIONES)

class Usuario:
    def __init__(self, nombre: str, clave: str, sal: bytes):
        self.nombre = nombre
        self.cambiar_clave = clave(clave)

    def cambiar_clave(self, clave: str) -> None:
        self.sal = hashlib.urandom(16)
        self.clave = derivar(clave, self.sal)

    def verificar_clave(self, clave: str) -> bool:
        return self.clave == derivar(clave, self.sal)

    