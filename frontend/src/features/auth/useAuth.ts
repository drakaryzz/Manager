import { useCallback, useState } from "react";
import type { AdminSession, LoginCredentials } from "./authTypes.ts";
import { getStoredSession, loginAdmin, logoutAdmin } from "./authService.ts";

export function useAuth() {
  const [session, setSession] = useState<AdminSession | null>(() =>
    getStoredSession(),
  );

  const login = useCallback((credentials: LoginCredentials): AdminSession => {
    const newSession = loginAdmin(credentials);
    setSession(newSession);
    return newSession;
  }, []);

  const logout = useCallback(() => {
    logoutAdmin();
    setSession(null);
  }, []);

  return {
    session,
    user: session?.user ?? null,
    isAuthenticated: Boolean(session),
    login,
    logout,
  };
}
