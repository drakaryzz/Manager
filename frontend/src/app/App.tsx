import { useState } from "react";
import { useAuth } from "@/features/auth/useAuth.ts";
import { useTheme } from "@/features/theme/useTheme";
import { useWorkshop } from "@/features/workshop/useWorkshop";
import { LoginPage } from "@/pages/loginpage";
import { AppLayout } from "@/components/layout/AppLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { TechniciansPage } from "@/pages/TechniciansPage";
import { EquipmentPage } from "@/pages/EquipmentPage";
import { SettingsPage } from "@/pages/SettingsPage";
import type { TechnicianSortColumn } from "@/features/technicians/TechnicianTable";
import type { SortState } from "@/lib/tableSort";
import type { SectionId } from "@/types/navigation";
import type { Workshop } from "@/types/workshop";

// Elige qué page mostrar según la sección activa
function renderSection(
  sectionId: SectionId,
  workshop: Workshop,
  onSaveWorkshop: (workshop: Workshop) => void,
  onViewTechnicians: () => void,
  technicianInitialSort: SortState<TechnicianSortColumn> | null,
) {
  switch (sectionId) {
    case "summary":
      return (
        <DashboardPage
          hourlyRate={workshop.hourlyRate}
          onViewTechnicians={onViewTechnicians}
        />
      );
    case "equipment":
      return <EquipmentPage hourlyRate={workshop.hourlyRate} />;
    case "technicians":
      return <TechniciansPage initialSort={technicianInitialSort} />;
    case "settings":
      return <SettingsPage workshop={workshop} onSave={onSaveWorkshop} />;
    case "reports":
      return (
        <div className="mx-auto max-w-6xl p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Reportes
          </h2>
        </div>
      );
  }
}

// Componente raíz: muestra el login hasta que se inicie sesión
export function App() {
  const { isAuthenticated, user, login, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { workshop, updateWorkshop } = useWorkshop();
  const [activeSection, setActiveSection] = useState<SectionId>("summary");
  // Orden con el que se abre Técnicos (solo cuando se llega desde el dashboard)
  const [technicianInitialSort, setTechnicianInitialSort] =
    useState<SortState<TechnicianSortColumn> | null>(null);

  // Navegación normal (menú): Técnicos se abre sin orden
  const handleNavigate = (section: SectionId) => {
    setTechnicianInitialSort(null);
    setActiveSection(section);
  };

  // Botón del dashboard: Técnicos se abre con más horas primero
  const handleViewTechnicians = () => {
    setTechnicianInitialSort({ column: "hours", direction: "desc" });
    setActiveSection("technicians");
  };

  if (!isAuthenticated) {
    return <LoginPage onLogin={login} />;
  }

  return (
    <AppLayout
      userName={user?.name ?? "Administrador"}
      avatarUrl={user?.avatarUrl}
      theme={theme}
      onToggleTheme={toggleTheme}
      onLogout={logout}
      workshop={workshop}
      activeSection={activeSection}
      onNavigate={handleNavigate}
    >
      {renderSection(
        activeSection,
        workshop,
        updateWorkshop,
        handleViewTechnicians,
        technicianInitialSort,
      )}
    </AppLayout>
  );
}

export default App;
