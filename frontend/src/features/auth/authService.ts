import axios, { AxiosError } from "axios";
import type { AdminSession, AdminUser, LoginCredentials } from "./authTypes.ts";

const SESSION_STORAGE_KEY = "workshop_manager_admin_session_v1";

const API_BASE = "/api";

// Traducir los mensajes más comunes.
const KNOWN_MESSAGES: Record<string, string> = {
  "Incorrect username or password.": "Usuario o contraseña incorrectos.",
  "Too many failed attempts. Please try again later.":
    "Demasiados intentos fallidos. Inténtalo de nuevo más tarde.",
  "Not authenticated": "No autenticado.",
  "Invalid or expired token.": "La sesión expiró. Vuelve a iniciar sesión.",
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface BackendUser {
  username: string;
  role: "admin" | "user";
}

interface LoginResponse {
  access_token: string;
  token_type: "bearer";
  user: BackendUser;
}

function translate(detail: string): string {
  return KNOWN_MESSAGES[detail] ?? detail;
}

// Cliente Axios único para toda la app
const http = axios.create({ baseURL: API_BASE });

// Interceptor: mete el token automáticamente en cada petición si hay sesión.
// Así no tienes que poner Authorization a mano en cada llamada futura.
http.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function toAdminUser(user: BackendUser): AdminUser {
  return {
    id: user.username,
    username: user.username,
    name:
      user.username === "admin" ? "Administrador del Taller" : user.username,
    role: "admin",
  };
}

// Convierte un error de Axios en un ApiError legible (con `detail` traducido)
function fromAxiosError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const ax = err as AxiosError<{ detail?: unknown }>;
    const raw = ax.response?.data?.detail;
    const detail =
      typeof raw === "string" ? raw : raw ? JSON.stringify(raw) : ax.message;
    return new ApiError(ax.response?.status ?? 0, translate(detail));
  }
  return new ApiError(
    0,
    err instanceof Error ? err.message : "Error desconocido",
  );
}

// Inicia sesión contra el backend real y guarda la sesión (con su token)
export async function loginAdmin(
  credentials: LoginCredentials,
): Promise<AdminSession> {
  const username = credentials.username.trim();
  const password = credentials.password;

  if (!username || !password) {
    throw new Error("Debes ingresar tu usuario y contraseña.");
  }

  try {
    const { data } = await http.post<LoginResponse>("/auth/login", {
      username,
      password,
    });

    // esta interfaz es solo de administración.
    if (data.user.role !== "admin") {
      throw new Error("Esta interfaz es solo para administradores del taller.");
    }

    const session: AdminSession = {
      user: toAdminUser(data.user),
      accessToken: data.access_token,
      loggedInAt: new Date().toISOString(),
    };

    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session;
  } catch (err) {
    // Si ya es nuestro ApiError (el de rol), no lo re-envolvemos
    if (err instanceof ApiError) throw err;
    throw fromAxiosError(err);
  }
}

// Recupera la sesión guardada si existe y tiene estructura válida
export function getStoredSession(): AdminSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as AdminSession;
    if (
      !parsed?.user?.username ||
      parsed.user.role !== "admin" ||
      !parsed.accessToken
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// Token del usuario actual (para el futuro cliente de /devices, etc.)
export function getAccessToken(): string | null {
  return getStoredSession()?.accessToken ?? null;
}

// Comprueba con /auth/me que el token guardado sigue siendo válido.
// true → mantener sesión; false → hay que cerrarla.
export async function verifySession(token: string): Promise<boolean> {
  try {
    const { data } = await http.get<BackendUser>("/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data.role === "admin";
  } catch (err) {
    if (axios.isAxiosError(err)) {
      if (err.response?.status === 401) return false; // token malo/expirado
      // Red caída o error del servidor: no expulsamos al usuario
      return true;
    }
    return true;
  }
}

// Elimina la sesión actual para cerrar sesión de forma segura
export function logoutAdmin(): void {
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
}
