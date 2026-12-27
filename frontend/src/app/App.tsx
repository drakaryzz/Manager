import { Routes, Route, Navigate } from "react-router";
import { useAuth } from "@/features/auth/useAuth.ts";
import { useTheme } from "@/features/theme/useTheme";
import { useWorkshop } from "@/features/workshop/useWorkshop";
import { LoginPage } from "@/pages/loginpage";
import { AppLayout } from "@/components/layout/AppLayout";

import { TechniciansPage } from "@/pages/TechniciansPage";
import { EquipmentPage } from "@/pages/EquipmentPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { DashboardPage } from "@/pages/DashboardPage";

import { SessionGuard } from "@/features/session/session";

export function App() {
  const { isAuthenticated, user, login, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { workshop, updateWorkshop } = useWorkshop();

  if (!isAuthenticated) {
    return <LoginPage onLogin={login} />;
  }

  return (
    <>
      <SessionGuard onLogout={logout} />
      <Routes>
        <Route
          element={
            <AppLayout
              userName={user?.name ?? "Administrador"}
              avatarUrl={user?.avatarUrl}
              theme={theme}
              onToggleTheme={toggleTheme}
              onLogout={logout}
              workshop={workshop}
            />
          }
        >
          <Route
            index
            element={<DashboardPage hourlyRate={workshop.hourlyRate} />}
          />
          <Route
            path="equipment"
            element={<EquipmentPage hourlyRate={workshop.hourlyRate} />}
          />
          <Route path="technicians" element={<TechniciansPage />} />
          <Route
            path="settings"
            element={
              <SettingsPage workshop={workshop} onSave={updateWorkshop} />
            }
          />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
