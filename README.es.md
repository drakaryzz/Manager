# Manager

[Leer en Inglés](README.md)

Aplicación de gestión para empresas, escrita en **Python** con **FastAPI** en el backend y **React** en el frontend.

El proyecto nace como una app web para un taller: registra y gestiona los equipos eléctricos y mecánicos que entran a reparación. A futuro evolucionará hacia una herramienta de gestión para empresas e instituciones pequeñas, similar a Odoo pero más sencilla: contabilidad, registros, tareas, actividades, programas y planes de trabajo.

### Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Frontend | React (TypeScript, Vite) |
| Pruebas | pytest |

### Estructura del repositorio

```
Manager/
├── backend/
│   ├── domain/          # Reglas de negocio (equipos, usuarios, errores)
│   ├── app/             # Casos de uso
│   ├── infrastructure/  # Repositorios y seguridad
│   ├── interfaces/api/  # API FastAPI (main, routers, schemas, dependencies)
│   └── tests/           # Pruebas automáticas
├── frontend/            # Aplicación React
├── pytest.ini
├── requirements.txt
└── README.md
```

### Requisitos

- Python 3.14 (o la versión que uses en tu entorno)
- Node.js y npm (para el frontend)
- Git

### Puesta en marcha

#### Backend

Desde la raíz del repositorio:

**Linux / macOS**

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cd backend
uvicorn interfaces.api.main:app --reload
```

**Windows (PowerShell)**

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt

cd backend
python -m uvicorn interfaces.api.main:app --reload
```

> Si PowerShell no deja activar el entorno o ejecutar `npm` porque los scripts están deshabilitados, ejecuta esto en esa terminal y vuelve a intentarlo:
>
> ```powershell
> Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
> ```
>
> Si usas CMD en lugar de PowerShell, activa el entorno con `.venv\Scripts\activate.bat`.

- API: <http://127.0.0.1:8000>
- Documentación interactiva (Swagger): <http://127.0.0.1:8000/docs>

#### Frontend

En una segunda terminal, desde la raíz del repositorio (los comandos son iguales en Linux, macOS y Windows):

```bash
cd frontend
npm install
npm run dev
```

### Pruebas

Desde la raíz del repositorio, con el entorno virtual activado:

```bash
pytest -v
```

`pytest.ini` ya configura la ruta de los módulos (`pythonpath = backend`) y la carpeta de pruebas.

### API disponible

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/devices` | Crea un equipo mecánico o eléctrico |
| `GET` | `/devices/{id}` | Consulta un equipo por su ID |
| `PATCH` | `/devices/{id}` | Corrige los datos de un equipo (no el ID ni el estado) |

Ejemplo de creación de un equipo mecánico:

```json
{
  "device_type": "mechanical",
  "id": "ABC12345",
  "hours_per_day": [8, 6, 7],
  "initial_cost_price": 500,
  "classification": "A"
}
```

Para un equipo eléctrico se usa `"device_type": "electrical"` y el campo `consumption_kw_h` en lugar de `classification`.

#### Reglas de validación

- **ID:** 3 letras seguidas de 5 dígitos (por ejemplo, `ABC12345`). Se guarda en mayúsculas.
- **Costo inicial:** entre 100 y 3000.
- **Horas por día:** lista de enteros entre 0 y 24.
- **Clasificación (mecánicos):** `A`, `B` o `C`.
- **Consumo kW/h (eléctricos):** entre 0 y 150.

#### Cálculo del precio final

- **Mecánico:** costo inicial + 5 % de (horas totales × tarifa por hora).
- **Eléctrico:** costo inicial + 6 % de (horas totales × consumo kW/h).

#### Códigos de respuesta

| Código | Significado |
|---|---|
| `201` | Equipo creado |
| `404` | Equipo no encontrado |
| `409` | Ya existe un equipo con ese ID |
| `422` | Datos inválidos |

### Estado actual y próximos pasos

- [x] Dominio de equipos (mecánicos y eléctricos) con validaciones
- [x] Endpoints para crear y consultar equipos, con pruebas
- [ ] Listar y eliminar equipos
- [ ] Definir el origen de la tarifa por hora (hoy es un valor fijo temporal)
- [ ] Capa de casos de uso (`app`)
- [ ] Persistencia en base de datos (hoy el repositorio es en memoria y los datos se pierden al reiniciar)
- [ ] Usuarios y autenticación
- [ ] Módulos de gestión empresarial (contabilidad, tareas, planes de trabajo)

### Convenciones de trabajo

- Rama de trabajo: `Test`.
- Código (nombres, comentarios y mensajes) en **inglés**.
- Mensajes de commit en **español**.
- El backend y el frontend se desarrollan de forma independiente, cada uno en su carpeta.

---
