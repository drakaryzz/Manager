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
    <div className="flex min-h-screen flex-col bg-slate-100 animate-fade-in transition-colors duration-300 dark:bg-slate-950">
      <Header
        userName={userName}
        avatarUrl={avatarUrl}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onLogout={onLogout}
      />
      <div className="flex flex-1">
        <Sidebar
          workshop={workshop}
          activeSection={activeSection}
          onNavigate={onNavigate}
        />
        <main className="flex-1">
          <div key={activeSection} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
