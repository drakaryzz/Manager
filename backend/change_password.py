import sys
from getpass import getpass

from domain.errors import ValidationError
from domain.users.user import User
from infrastructure.database import connect
from infrastructure.repositories.sqlite_session_repository import SqliteSessionRepository

name = input("Usuario: ").strip()
password = getpass("Nueva contraseña: ")
try:
    user = User.create(name, password)   # valida y calcula el hash
except ValidationError as error:
    sys.exit(str(error))

conn = connect()
cursor = conn.execute(
    "UPDATE users SET password_salt = ?, password_hash = ? WHERE username = ?",
    (user.salt, user.password_hash, user.username))
conn.commit()
SqliteSessionRepository(conn).delete_user(user.username)   # cierra sus sesiones
conn.close()
print("Contraseña cambiada." if cursor.rowcount else "Ese usuario no existe.")