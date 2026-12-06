import { useAuth } from "@/features/auth/useAuth.ts";

import { AppLayout } from "@/components/layout/AppLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage } from "@/pages/LoginPage";

export function App() {
  const { isAuthenticated, user, login, logout } = useAuth();

  if (!isAuthenticated) {
    return <LoginPage onLogin={login} />;
  }

  return (
    <AppLayout userName={user?.name ?? "Administrador"} onLogout={logout}>
      <DashboardPage />
    </AppLayout>
  );
}

export default App;
