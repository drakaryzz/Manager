#Crea el archivo de la base de datos con sus tablas y los usuarios iniciales.

import logging

from app.users.user_service import ADMIN_USERNAME, USER_USERNAME, ensure_default_users
from infrastructure.config import get_seed_passwords
from infrastructure.database import connect, get_db_path
from infrastructure.repositories.sqlite_device_repository import SqliteDeviceRepository
from infrastructure.repositories.sqlite_user_repository import SqliteUserRepository

logging.getLogger("app.users.user_service").setLevel(logging.ERROR)


def main() -> None:
    # Crea la carpeta y el archivo .db si todavía no existen
    conn = connect()
    try:
        SqliteDeviceRepository(conn)          # crea la tabla "devices" si no existe
        users = SqliteUserRepository(conn)    # crea la tabla "users" si no existe

        usuarios_antes = users.count()
        admin_password, user_password = get_seed_passwords()
        ensure_default_users(users, admin_password, user_password)  # solo si no hay usuarios

        print(f"Base de datos lista: {get_db_path()}")
        if usuarios_antes == 0:
            print(f"Usuarios iniciales creados: '{ADMIN_USERNAME}' (administrador) "
                  f"y '{USER_USERNAME}' (usuario común).")
            print("Cambia sus contraseñas antes de usar el sistema en serio.")
        else:
            print("La base de datos ya tenía usuarios; no se creó ninguno nuevo.")
        print(f"Usuarios en la base de datos: {users.count()}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()