import { useCallback, useEffect, useState } from "react";
import type { AdminSession, LoginCredentials } from "./authTypes.ts";
import {
  getStoredSession,
  loginAdmin,
  logoutAdmin,
  verifySession,
} from "./authService.ts";

export function useAuth() {
  const [session, setSession] = useState<AdminSession | null>(() =>
    getStoredSession(),
  );
  const [checkingSession, setCheckingSession] = useState(false);

  // Si había una sesión guardada (p. ej. tras recargar la página), valida el token
  useEffect(() => {
    const stored = getStoredSession();
    if (!stored) return;

    let cancelled = false;
    setCheckingSession(true);

    verifySession(stored.accessToken)
      .then((valid) => {
        if (cancelled || valid) return;
        logoutAdmin();
        setSession(null);
      })
      .catch(() => {
        // Si falla la red no cerramos la sesión
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<AdminSession> => {
      const newSession = await loginAdmin(credentials);
      setSession(newSession);
      return newSession;
    },
    [],
  );

  const logout = useCallback(() => {
    logoutAdmin();
    setSession(null);
  }, []);

  return {
    session,
    user: session?.user ?? null,
    isAuthenticated: Boolean(session),
    checkingSession,
    login,
    logout,
  };
}
