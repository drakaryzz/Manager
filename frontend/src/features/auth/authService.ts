import axios from "axios";
import type { AdminSession, AdminUser, LoginCredentials } from "./authTypes.ts";
import {
  ApiError,
  fromAxiosError,
  http,
  SESSION_STORAGE_KEY,
} from "@/lib/apiClient";

export { ApiError } from "@/lib/apiClient";

interface BackendUser {
  username: string;
  role: "admin" | "user";
}

interface LoginResponse {
  access_token: string;
  token_type: "bearer";
  user: BackendUser;
}

function toAdminUser(user: BackendUser): AdminUser {
  return {
    id: user.username,
    username: user.username,
    name:
      user.username === "admin" ? "Administrador del Taller" : user.username,
    role: "admin",
  };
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

// Token del usuario actual
export function getAccessToken(): string | null {
  return getStoredSession()?.accessToken ?? null;
}

// Comprueba con /auth/me que el token guardado sigue siendo válido
export async function verifySession(token: string): Promise<boolean> {
  try {
    const { data } = await http.get<BackendUser>("/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data.role === "admin";
  } catch (err) {
    if (axios.isAxiosError(err)) {
      if (err.response?.status === 401) return false;
      return true;
    }
    return true;
  }
}

export function logoutAdmin(): void {
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
}
