# Manager

🇪🇸 [Español](#-español) · 🇬🇧 [English](#-english)

---

## 🇪🇸 Español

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

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cd backend
uvicorn interfaces.api.main:app --reload
```

- API: <http://127.0.0.1:8000>
- Documentación interactiva (Swagger): <http://127.0.0.1:8000/docs>

#### Frontend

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

## 🇬🇧 English

Business management application written in **Python** with **FastAPI** on the backend and **React** on the frontend.

The project starts as a web app for a workshop: it registers and manages the electrical and mechanical devices that come in for repair. In the future it will grow into a management tool for small companies and institutions, similar to Odoo but simpler: accounting, records, tasks, activities, programs and work plans.

### Tech stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Frontend | React (TypeScript, Vite) |
| Testing | pytest |

### Repository structure

```
Manager/
├── backend/
│   ├── domain/          # Business rules (devices, users, errors)
│   ├── app/             # Use cases
│   ├── infrastructure/  # Repositories and security
│   ├── interfaces/api/  # FastAPI API (main, routers, schemas, dependencies)
│   └── tests/           # Automated tests
├── frontend/            # React application
├── pytest.ini
├── requirements.txt
└── README.md
```

### Requirements

- Python 3.14 (or the version used in your environment)
- Node.js and npm (for the frontend)
- Git

### Getting started

#### Backend

From the repository root:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cd backend
uvicorn interfaces.api.main:app --reload
```

- API: <http://127.0.0.1:8000>
- Interactive documentation (Swagger): <http://127.0.0.1:8000/docs>

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Testing

From the repository root, with the virtual environment activated:

```bash
pytest -v
```

`pytest.ini` already sets the module path (`pythonpath = backend`) and the tests folder.

### Available API

| Method | Path | Description |
|---|---|---|
| `POST` | `/devices` | Creates a mechanical or electrical device |
| `GET` | `/devices/{id}` | Retrieves a device by its ID |

Example of creating a mechanical device:

```json
{
  "device_type": "mechanical",
  "id": "ABC12345",
  "hours_per_day": [8, 6, 7],
  "initial_cost_price": 500,
  "classification": "A"
}
```

For an electrical device, use `"device_type": "electrical"` and the `consumption_kw_h` field instead of `classification`.

#### Validation rules

- **ID:** 3 letters followed by 5 digits (e.g. `ABC12345`). Stored in uppercase.
- **Initial cost:** between 100 and 3000.
- **Hours per day:** list of integers between 0 and 24.
- **Classification (mechanical):** `A`, `B` or `C`.
- **Consumption kW/h (electrical):** between 0 and 150.

#### Final price calculation

- **Mechanical:** initial cost + 5% of (total hours × hourly rate).
- **Electrical:** initial cost + 6% of (total hours × kW/h consumption).

#### Response codes

| Code | Meaning |
|---|---|
| `201` | Device created |
| `404` | Device not found |
| `409` | A device with that ID already exists |
| `422` | Invalid data |

### Current status and next steps

- [x] Device domain (mechanical and electrical) with validations
- [x] Endpoints to create and retrieve devices, with tests
- [ ] List and delete devices
- [ ] Decide where the hourly rate comes from (currently a temporary fixed value)
- [ ] Use-case layer (`app`)
- [ ] Database persistence (the repository is currently in memory, so data is lost on restart)
- [ ] Users and authentication
- [ ] Business management modules (accounting, tasks, work plans)

### Working conventions

- Working branch: `Test`.
- Code (names, comments and messages) in **English**.
- Commit messages in **Spanish**.
- Backend and frontend are developed independently, each in its own folder.
