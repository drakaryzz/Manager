# Manager

[Read in Spanish](README.es.md)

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

> If PowerShell refuses to activate the environment or run `npm` because scripts are disabled, run this in that terminal and try again:
>
> ```powershell
> Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
> ```
>
> If you use CMD instead of PowerShell, activate the environment with `.venv\Scripts\activate.bat`.

- API: <http://127.0.0.1:8000>
- Interactive documentation (Swagger): <http://127.0.0.1:8000/docs>

#### Frontend

In a second terminal, from the repository root (the commands are the same on Linux, macOS and Windows):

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
| `PATCH` | `/devices/{id}` | Corrects a device's data (not its ID or status) |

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