import axios, { AxiosError } from "axios";

export const SESSION_STORAGE_KEY = "workshop_manager_admin_session_v1";
export const AUDIT_LOGIN_HISTORY_KEY = "workshop_manager_admin_audit_logins_v1";

const API_BASE = "/api";

// Traducciones exactas de mensajes conocidos del backend
const KNOWN_MESSAGES: Record<string, string> = {
  // Auth
  "Incorrect username or password.": "Usuario o contraseña incorrectos.",
  "Too many failed attempts. Please try again later.":
    "Demasiados intentos fallidos. Inténtalo de nuevo más tarde.",
  "Not authenticated": "No autenticado.",
  "Invalid or expired token.": "La sesión expiró. Vuelve a iniciar sesión.",

  // Técnicos
  "Technician not found.": "Técnico no encontrado.",
  "Technician not found": "Técnico no encontrado.",
  "A technician with this ID already exists.":
    "Ya existe un técnico con ese ID.",
  "Technician with this ID already exists.": "Ya existe un técnico con ese ID.",
  "Invalid specialty.": "Especialidad inválida.",

  // Equipos / devices
  "Device not found.": "Equipo no encontrado.",
  "Device not found": "Equipo no encontrado.",
  "A device with this ID already exists.": "Ya existe un equipo con ese ID.",
  "Device with this ID already exists.": "Ya existe un equipo con ese ID.",
  "The ID must be 8 characters long: 3 letters followed by 5 digits (e.g., ABC12345).":
    "El ID debe tener 8 caracteres: 3 letras seguidas de 5 dígitos (ej. ABC12345).",
  "Invalid device type.": "Tipo de equipo inválido.",
  "Invalid status.": "Estado inválido.",
  "Invalid technician.": "Técnico inválido.",
  "Technician is not active.": "El técnico seleccionado no está activo.",
  "Technician is inactive.": "El técnico seleccionado no está activo.",
  "Cannot delete technician with assigned devices.":
    "No se puede eliminar un técnico con equipos asignados.",
  "Technician has assigned devices.": "El técnico tiene equipos asignados.",

  // Usuarios
  "User not found.": "Usuario no encontrado.",
  "User not found": "Usuario no encontrado.",
  "User already exists.": "Ya existe un usuario con ese nombre.",
  "Username already exists.": "Ya existe un usuario con ese nombre.",
  "A user with this username already exists.":
    "Ya existe un usuario con ese nombre.",
  "Invalid role.": "Rol inválido.",
  "Cannot delete yourself.": "No puedes eliminar tu propio usuario.",
  "Cannot delete the last admin.":
    "No se puede eliminar al último administrador.",
};

// Patrones para errores de validación de FastAPI/Pydantic y similares
const PATTERN_MESSAGES: Array<[RegExp, string]> = [
  [/^Field required$/i, "Este campo es obligatorio."],
  [/^Input should be a valid integer/i, "Debe ser un número entero válido."],
  [/^Input should be a valid number/i, "Debe ser un número válido."],
  [/^Input should be a valid string/i, "Debe ser texto válido."],
  [/^Input should be a valid boolean/i, "Debe ser verdadero o falso."],
  [
    /^Input should be greater than or equal to (\d+)/i,
    "El valor es demasiado pequeño.",
  ],
  [
    /^Input should be less than or equal to (\d+)/i,
    "El valor es demasiado grande.",
  ],
  [/^String should have at least (\d+)/i, "El texto es demasiado corto."],
  [/^String should have at most (\d+)/i, "El texto es demasiado largo."],
  [/^String should match pattern/i, "El formato del valor no es válido."],
  [
    /^The ID must be 8 characters long:\s*3 letters followed by 5 digits.*$/i,
    "El ID debe tener 8 caracteres: 3 letras seguidas de 5 dígitos (ej. ABC12345).",
  ],
];

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Limpia prefijos técnicos de Pydantic v2 antes de traducir
function stripTechnicalPrefix(detail: string): string {
  return detail
    .trim()
    .replace(/^Value error,\s*/i, "")
    .replace(/^Assertion failed,\s*/i, "")
    .trim();
}

export function translate(detail: string): string {
  const clean = stripTechnicalPrefix(detail);
  if (!clean) return detail;

  if (KNOWN_MESSAGES[clean]) return KNOWN_MESSAGES[clean];

  const lower = clean.toLowerCase();
  for (const [key, value] of Object.entries(KNOWN_MESSAGES)) {
    if (key.toLowerCase() === lower) return value;
  }

  for (const [pattern, replacement] of PATTERN_MESSAGES) {
    if (pattern.test(clean)) {
      return clean.replace(pattern, replacement).trim();
    }
  }

  return clean;
}

function getStoredToken(): string | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: unknown };
    return typeof parsed?.accessToken === "string" ? parsed.accessToken : null;
  } catch {
    return null;
  }
}

export const http = axios.create({ baseURL: API_BASE });

http.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function decodeJwtIat(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const payload = JSON.parse(atob(padded)) as { iat?: unknown };
    return typeof payload.iat === "number" ? payload.iat * 1000 : null;
  } catch {
    return null;
  }
}

interface StoredLogin {
  username: string;
  at: number;
}

// Captura la respuesta de login para registrar qué usuario inició sesión
http.interceptors.response.use((response) => {
  const url = response.config.url ?? "";
  const isLogin =
    response.config.method?.toLowerCase() === "post" &&
    url.replace(/\/+$/, "").endsWith("/auth/login");

  if (isLogin && response.status >= 200 && response.status < 300) {
    const data = response.data as {
      access_token?: string;
      accessToken?: string;
      username?: string;
      user?: { username?: string };
    };

    const token = data?.access_token ?? data?.accessToken;
    const username = data?.user?.username ?? data?.username ?? null;

    if (username) {
      const iat = token ? decodeJwtIat(token) : null;
      const at: number = iat ?? Date.now();
      try {
        const raw = window.sessionStorage.getItem(AUDIT_LOGIN_HISTORY_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        const list: StoredLogin[] = Array.isArray(parsed) ? parsed : [];
        list.push({ username, at });
        window.sessionStorage.setItem(
          AUDIT_LOGIN_HISTORY_KEY,
          JSON.stringify(list.slice(-20)),
        );
      } catch {
        // ignorar
      }
    }
  }

  return response;
});

export function fromAxiosError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const ax = err as AxiosError<{ detail?: unknown }>;
    const raw = ax.response?.data?.detail;

    if (typeof raw === "string") {
      return new ApiError(ax.response?.status ?? 0, translate(raw));
    }

    if (Array.isArray(raw)) {
      const messages = raw
        .map((item) => {
          if (typeof item === "string") return translate(item);
          if (
            item &&
            typeof item === "object" &&
            "msg" in item &&
            typeof (item as { msg: unknown }).msg === "string"
          ) {
            return translate((item as { msg: string }).msg);
          }
          return JSON.stringify(item);
        })
        .filter(Boolean);

      if (messages.length > 0) {
        return new ApiError(ax.response?.status ?? 0, messages.join(". "));
      }
    }

    if (raw) {
      return new ApiError(ax.response?.status ?? 0, JSON.stringify(raw));
    }

    const fallback = ax.response
      ? ax.message
      : "No se pudo conectar con el servidor. Verifica tu conexión.";
    return new ApiError(ax.response?.status ?? 0, fallback);
  }

  return new ApiError(
    0,
    err instanceof Error ? err.message : "Error desconocido",
  );
}
