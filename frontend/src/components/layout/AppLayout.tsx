// src/components/layout/AppLayout.tsx
import { Outlet, useLocation } from "react-router";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import type { Workshop } from "@/types/workshop";

interface AppLayoutProps {
  userName: string;
  avatarUrl?: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onLogout: () => void;
  workshop: Workshop;
}

export function AppLayout({
  userName,
  avatarUrl,
  theme,
  onToggleTheme,
  onLogout,
  workshop,
}: AppLayoutProps) {
  const location = useLocation();

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100 transition-colors duration-300 dark:bg-slate-950">
      <div className="shrink-0">
        <Header
          userName={userName}
          avatarUrl={avatarUrl}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onLogout={onLogout}
        />
      </div>

      <div className="flex min-h-0 flex-1">
        <Sidebar workshop={workshop} />
        <main className="min-w-0 flex-1 overflow-y-auto">
          {/* key={pathname} re-monta el wrapper en cada cambio de ruta,
              así se re-dispara la animación fade-in */}
          <div key={location.pathname} className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
