import type { ReactNode } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import type { SectionId } from "@/types/navigation";
import type { Workshop } from "@/types/workshop";

interface AppLayoutProps {
  userName: string;
  avatarUrl?: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onLogout: () => void;
  children: ReactNode;
  activeSection: SectionId;
  onNavigate: (sectionId: SectionId) => void;
  workshop: Workshop;
}

export function AppLayout({
  userName,
  avatarUrl,
  theme,
  onToggleTheme,
  onLogout,
  activeSection,
  onNavigate,
  children,
  workshop,
}: AppLayoutProps) {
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
        <Sidebar
          workshop={workshop}
          activeSection={activeSection}
          onNavigate={onNavigate}
        />
        <main className="min-w-0 flex-1 overflow-y-auto">
          <div key={activeSection} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
