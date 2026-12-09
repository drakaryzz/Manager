# Gestión de Taller · Workshop Manager

<a id="es"></a>

**Español** · [English ↓](#en)

---

## Gestión de Taller

Panel de administración para un taller de reparaciones. Permite registrar equipos
recibidos, asignarlos a técnicos, calcular el precio estimado de la reparación
según la tarifa horaria del taller y llevar un resumen semanal de facturación.

> **Estado del proyecto**: la persistencia actual es `localStorage` mientras el
> backend está en desarrollo. La capa de hooks (`useEquipment`, `useTechnicians`,
> `useWorkshop`, `useAuth`, `useTheme`) está pensada para sustituir el
> almacenamiento local por llamadas a API sin tocar la UI.

---

### Características

- **Autenticación simulada** con pantalla de login y cierre de sesión.
- **Tema claro / oscuro** con transiciones suaves y persistencia.
- **CRUD de equipos**: crear, editar, eliminar, filtrar y ordenar.
- **CRUD de técnicos**: crear, habilitar/deshabilitar, eliminar (bloqueado si
  tienen equipos asignados), filtrar por especialidad y ordenar.
- **Cálculo de precio** por equipo según tipo, horas diarias y tarifa del taller.
- **Resumen semanal** con totales, promedios, desglose por estado y por tipo.
- **Confirmaciones** antes de acciones destructivas (eliminar, restablecer).
- **Persistencia local** con validación de esquema al cargar desde `localStorage`.
- **Formularios accesibles** con validación inline, focus trap en modales y
  cierre con `Escape`.

---

### Stack

- **React** + **TypeScript**
- **Vite** como bundler
- **Tailwind CSS** para estilos y tema oscuro
- **React Hook Form** para formularios
- **Lucide React** para iconografía

> Ajusta las versiones exactas según tu `package.json`.

---

### Requisitos

- Node.js 18+ (recomendado 20+)
- npm, pnpm o yarn

---

### Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. Arrancar en desarrollo
npm run dev

# 3. Build de producción
npm run build

# 4. Previsualizar el build
npm run preview
```

Por defecto Vite sirve la app en `http://localhost:5173`.

---

### Estructura del proyecto

```
src/
├── app/
│   └── App.tsx            # Componente raíz: login, layout y navegación
├── components/
│   ├── layout/            # AppLayout, Header, Sidebar, UserAvatar
│   └── ui/                # ConfirmDialog, Select, SortIcon, SortableHeader
├── features/
│   ├── auth/              # useAuth, LoginForm, tipos de credenciales
│   ├── equipment/         # Página y componentes de equipos
│   ├── technicians/       # Página y componentes de técnicos
│   ├── theme/             # useTheme
│   └── workshop/          # useWorkshop
├── lib/
│   ├── pricing.ts         # Cálculo de precio por equipo
│   ├── statistics.ts      # Totales y comparativas
│   └── tableSort.ts       # Hook y utilidades de ordenamiento
├── pages/                 # LoginPage, DashboardPage, EquipmentPage,
│                          # TechniciansPage, SettingsPage
├── types/                 # Tipos compartidos (equipment, technician, workshop…)
├── main.tsx               # Punto de entrada
└── index.css              # Estilos globales (Tailwind)
```

---

### Flujo de la aplicación

1. **Login**: sin sesión, la app muestra solo `LoginPage`.
2. **Layout principal**: header con tema, avatar y logout; sidebar con navegación
   entre secciones.
3. **Secciones**:
   - **Resumen semanal**: KPIs y gráficos básicos del taller.
   - **Equipos**: alta y edición de equipos, filtros y ordenamiento.
   - **Técnicos**: alta, activación/desactivación y eliminación.
   - **Configuración**: datos del taller y tarifa horaria.
   - **Reportes**: placeholder para futuras implementaciones.

---

### Modelo de datos

Mientras el backend está en desarrollo, todo se guarda en `localStorage` bajo
claves versionadas:

| Clave                              | Contenido                      |
| ---------------------------------- | ------------------------------ |
| `workshop_manager_equipment_v1`    | Lista de equipos               |
| `workshop_manager_technicians_v2`  | Lista de técnicos              |
| `workshop_manager_workshop_*`      | Configuración del taller       |
| `workshop_manager_theme`           | Tema actual (`light` / `dark`) |
| `workshop_manager_auth`            | Sesión simulada                |

Al cargar, cada `use*` hook valida la forma de los datos. Si están dañados o no
coinciden con el esquema, se restablecen a los valores iniciales de demo. Esta
validación es intencional: cuando el backend entre en juego, el mismo contrato de
tipos se puede reutilizar para validar respuestas de la API.

#### `Equipment`

```ts
type EquipmentStatus =
  | "under_review"
  | "in_repair"
  | "ready_for_pickup"
  | "delivered";

interface EquipmentBase {
  id: string;                // "EQ-001"
  intakeDate: string;        // ISO YYYY-MM-DD
  deliveryDate?: string;     // Solo si status === "delivered"
  initialCost: number;
  status: EquipmentStatus;
  technicianId: string;      // "TEC-001"
  dailyHours: DailyHours;    // horas por día (0–24)
}

type Equipment =
  | (EquipmentBase & { type: "mechanical"; classification: "A" | "B" | "C" })
  | (EquipmentBase & { type: "electrical"; hourlyPowerConsumption: number });
```

#### `Technician`

```ts
interface Technician {
  id: string;                // "TEC-001"
  name: string;
  lastName: string;
  specialty: string;         // "Mecánica" | "Eléctrica" | "General"
  active: boolean;
  maxWeeklyHours: number;
}
```

#### `Workshop`

```ts
interface Workshop {
  name: string;
  address: string;
  hourlyRate: number;        // usado para calcular precios
}
```

---

### Cálculo de precio

La lógica vive en `src/lib/pricing.ts` y se consume desde:

- `EquipmentTable` (precio por fila).
- `EquipmentSummary` (totales y comparativas).
- `EquipmentForm` (vista previa en vivo al crear/editar).

Reglas resumidas:

- **Horas totales**: suma de `dailyHours` de los 7 días.
- **Mecánicos**: recargo del 5 % sobre `totalHours × hourlyRate`.
- **Eléctricos**: recargo del 6 % sobre `totalHours × hourlyPowerConsumption`.
- **Precio final**: `initialCost + recargo`.

> Si vas a cambiar las fórmulas, actualiza también la etiqueta descriptiva en
> `EquipmentForm` (`surchargeLabel`) para que el usuario vea la operación real.

---

### Ordenamiento de tablas

Introducido de forma modular para evitar duplicar lógica entre tablas:

- **`useTableSort`** gestiona el estado (`desc → asc → none`, una columna a la vez).
- **`applySort`** aplica los comparadores de la columna activa.
- **`SortableHeader`** renderiza el `<button>` accesible con `aria-label`.
- **`SortIcon`** dibuja el indicador visual según la dirección.

Columnas ordenables:

| Tabla     | Columnas                                  |
| --------- | ----------------------------------------- |
| Técnicos  | ID, horas semanales, estado               |
| Equipos   | ID, horas totales, precio final, estado   |

Para añadir una columna nueva, solo hay que:

1. Añadir la clave al tipo `XxxSortColumn`.
2. Añadir su comparador en el `applySort` de la página.
3. Cambiar el `<th>` por `<SortableHeader>`.

---

### Accesibilidad

- Modales con `role="dialog"`, `aria-modal`, focus trap y `Escape` para cerrar.
- `aria-invalid` y `aria-describedby` en campos con error.
- Botones con `aria-label` descriptivo (por ejemplo, "Eliminar equipo EQ-001").
- Ciclo de foco devuelto al elemento que abrió el diálogo.
- Soporte de `motion-reduce` para animaciones.

---

### Estilos y tema

- Tailwind CSS con clases utilitarias.
- Tema oscuro controlado por la clase `dark` en el `<html>`, gestionado por
  `useTheme` y persistido en `localStorage`.
- Paleta: ámbar para acciones primarias, teal para secciones destacadas,
  slate para neutros.
- Estados visuales consistentes vía `equipmentStatus.ts` (badges y barras).

---

### Convenciones

- **Commits**: [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat:`, `fix:`, `refactor:`, `docs:`…).
- **Componentes**: PascalCase, archivo con el mismo nombre.
- **Hooks**: prefijo `use`, en `features/<dominio>/` o `lib/`.
- **Tipos**: en `src/types/`, sin lógica.
- **Persistencia**: cada hook `use*` valida y aísla sus datos.

---

### Licencia

Uso interno / demo. Ajusta esta sección según la licencia que elijas.

---
---

<a id="en"></a>

[Español ↑](#es) · **English**

---

## Workshop Manager

Admin panel for a repair workshop. Register incoming equipment, assign it to
technicians, estimate repair prices based on the workshop hourly rate, and get
a weekly billing summary.

> **Project status**: persistence currently uses `localStorage` while the backend
> is under development. The hooks layer (`useEquipment`, `useTechnicians`,
> `useWorkshop`, `useAuth`, `useTheme`) is designed so local storage can be
> replaced by API calls without touching the UI.

---

### Features

- **Simulated authentication** with login and logout.
- **Light / dark theme** with smooth transitions and persistence.
- **Equipment CRUD**: create, edit, delete, filter and sort.
- **Technician CRUD**: create, enable/disable, delete (blocked while assigned
  to equipment), filter by specialty and sort.
- **Price calculation** per equipment based on type, daily hours and workshop
  hourly rate.
- **Weekly summary** with totals, averages and breakdowns by status and type.
- **Confirmations** before destructive actions (delete, reset).
- **Local persistence** with schema validation on load.
- **Accessible forms** with inline validation, modal focus trap and `Escape` to
  close.

---

### Stack

- **React** + **TypeScript**
- **Vite** as bundler
- **Tailwind CSS** for styles and dark mode
- **React Hook Form** for forms
- **Lucide React** for icons

> Adjust exact versions to match your `package.json`.

---

### Requirements

- Node.js 18+ (20+ recommended)
- npm, pnpm or yarn

---

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Start in development
npm run dev

# 3. Production build
npm run build

# 4. Preview the build
npm run preview
```

Vite serves the app at `http://localhost:5173` by default.

---

### Project structure

```
src/
├── app/
│   └── App.tsx            # Root component: login, layout and navigation
├── components/
│   ├── layout/            # AppLayout, Header, Sidebar, UserAvatar
│   └── ui/                # ConfirmDialog, Select, SortIcon, SortableHeader
├── features/
│   ├── auth/              # useAuth, LoginForm, credentials types
│   ├── equipment/         # Equipment page and components
│   ├── technicians/       # Technician page and components
│   ├── theme/             # useTheme
│   └── workshop/          # useWorkshop
├── lib/
│   ├── pricing.ts         # Per-equipment price calculation
│   ├── statistics.ts      # Totals and comparisons
│   └── tableSort.ts       # Sorting hook and utilities
├── pages/                 # LoginPage, DashboardPage, EquipmentPage,
│                          # TechniciansPage, SettingsPage
├── types/                 # Shared types (equipment, technician, workshop…)
├── main.tsx               # Entry point
└── index.css              # Global styles (Tailwind)
```

---

### Application flow

1. **Login**: without a session, only `LoginPage` renders.
2. **Main layout**: header with theme, avatar and logout; sidebar with section
   navigation.
3. **Sections**:
   - **Weekly summary**: workshop KPIs and basic charts.
   - **Equipment**: create and edit equipment, filters and sorting.
   - **Technicians**: create, toggle active state and delete.
   - **Settings**: workshop data and hourly rate.
   - **Reports**: placeholder for future work.

---

### Data model

While the backend is under development, everything is stored in `localStorage`
under versioned keys:

| Key                                | Content                       |
| ---------------------------------- | ----------------------------- |
| `workshop_manager_equipment_v1`    | Equipment list                |
| `workshop_manager_technicians_v2`  | Technician list               |
| `workshop_manager_workshop_*`      | Workshop configuration        |
| `workshop_manager_theme`           | Current theme (`light`/`dark`)|
| `workshop_manager_auth`            | Simulated session             |

On load, each `use*` hook validates the data shape. If data is corrupted or
doesn't match the schema, it falls back to the demo defaults. This validation is
intentional: once the backend is wired in, the same type contract can be reused
to validate API responses.

#### `Equipment`

```ts
type EquipmentStatus =
  | "under_review"
  | "in_repair"
  | "ready_for_pickup"
  | "delivered";

interface EquipmentBase {
  id: string;                // "EQ-001"
  intakeDate: string;        // ISO YYYY-MM-DD
  deliveryDate?: string;     // Only when status === "delivered"
  initialCost: number;
  status: EquipmentStatus;
  technicianId: string;      // "TEC-001"
  dailyHours: DailyHours;    // hours per day (0–24)
}

type Equipment =
  | (EquipmentBase & { type: "mechanical"; classification: "A" | "B" | "C" })
  | (EquipmentBase & { type: "electrical"; hourlyPowerConsumption: number });
```

#### `Technician`

```ts
interface Technician {
  id: string;                // "TEC-001"
  name: string;
  lastName: string;
  specialty: string;         // "Mecánica" | "Eléctrica" | "General"
  active: boolean;
  maxWeeklyHours: number;
}
```

#### `Workshop`

```ts
interface Workshop {
  name: string;
  address: string;
  hourlyRate: number;        // used for price calculation
}
```

---

### Price calculation

The logic lives in `src/lib/pricing.ts` and is consumed from:

- `EquipmentTable` (price per row).
- `EquipmentSummary` (totals and comparisons).
- `EquipmentForm` (live preview while creating/editing).

Summary of the rules:

- **Total hours**: sum of `dailyHours` across the 7 days.
- **Mechanical**: 5% surcharge over `totalHours × hourlyRate`.
- **Electrical**: 6% surcharge over `totalHours × hourlyPowerConsumption`.
- **Final price**: `initialCost + surcharge`.

> If you change the formulas, also update the descriptive label in
> `EquipmentForm` (`surchargeLabel`) so users see the actual operation.

---

### Table sorting

Added modularly to avoid duplicating logic across tables:

- **`useTableSort`** manages state (`desc → asc → none`, one column at a time).
- **`applySort`** applies the active column's comparators.
- **`SortableHeader`** renders the accessible `<button>` with `aria-label`.
- **`SortIcon`** draws the visual indicator for the current direction.

Sortable columns:

| Table       | Columns                                    |
| ----------- | ------------------------------------------ |
| Technicians | ID, weekly hours, status                   |
| Equipment   | ID, total hours, final price, status       |

To add a new sortable column:

1. Add the key to the `XxxSortColumn` type.
2. Add its comparator in the page's `applySort` call.
3. Replace the `<th>` with `<SortableHeader>`.

---

### Accessibility

- Modals with `role="dialog"`, `aria-modal`, focus trap and `Escape` to close.
- `aria-invalid` and `aria-describedby` on fields with errors.
- Buttons with descriptive `aria-label` (e.g. "Delete equipment EQ-001").
- Focus is returned to the element that opened the dialog.
- `motion-reduce` support for animations.

---

### Styles and theming

- Tailwind CSS with utility classes.
- Dark mode controlled by the `dark` class on `<html>`, managed by `useTheme`
  and persisted in `localStorage`.
- Palette: amber for primary actions, teal for highlighted sections, slate for
  neutrals.
- Consistent visual states via `equipmentStatus.ts` (badges and bars).

---

### Conventions

- **Commits**: [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat:`, `fix:`, `refactor:`, `docs:`…).
- **Components**: PascalCase, file named after the component.
- **Hooks**: `use` prefix, under `features/<domain>/` or `lib/`.
- **Types**: in `src/types/`, no logic.
- **Persistence**: each `use*` hook validates and isolates its data.

---

### License

Internal / demo use. Adjust this section according to the license you choose.