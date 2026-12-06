import type { AdminSession, LoginCredentials } from "./authTypes.ts";

const SESSION_STORAGE_KEY = "workshop_manager_admin_session_v1";

// Credenciales de prueba para facilitar las pruebas mientras no haya backend
export const DEMO_ADMIN_CREDENTIALS: LoginCredentials = {
  username: "admin",
  password: "admin123",
};

// Valida las credenciales básicas y crea la sesión del administrador
export function loginAdmin(credentials: LoginCredentials): AdminSession {
  const cleanUsername = credentials.username.trim();
  const password = credentials.password;

  if (!cleanUsername || !password) {
    throw new Error("Debes ingresar tu usuario y contraseña.");
  }
  const isValidName = cleanUsername === DEMO_ADMIN_CREDENTIALS.username;
  const isValidPassword = password === DEMO_ADMIN_CREDENTIALS.password;

  if (!isValidName) {
    throw new Error("Usuario incorrecto.");
  }
  if (!isValidPassword) {
    throw new Error("Contraseña incorrecta.");
  }

  const session: AdminSession = {
    user: {
      id: "admin-1",
      username: cleanUsername,
      name: "Administrador del Taller",
      role: "admin",
    },
    loggedInAt: new Date().toISOString(),
  };

  window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  return session;
}

// Recupera la sesión guardada si existe y tiene estructura válida
export function getStoredSession(): AdminSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as AdminSession;
    if (!parsed?.user?.username || parsed.user.role !== "admin") {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

// Elimina la sesión actual para cerrar sesión de forma segura
export function logoutAdmin(): void {
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
}
