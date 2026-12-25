import {
  FileText,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Workshop } from "@/types/workshop";
import type { SectionId } from "@/types/navigation";

interface NavItem {
  id: SectionId;
  label: string;
  icon: LucideIcon;
}

interface SidebarProps {
  workshop: Workshop;
  activeSection: SectionId;
  onNavigate: (sectionId: SectionId) => void;
}

const NAV_ITEMS: NavItem[] = [
  { id: "summary", label: "Resumen semanal", icon: LayoutDashboard },
  { id: "equipment", label: "Equipos", icon: Wrench },
  { id: "technicians", label: "Técnicos", icon: Users },
  { id: "reports", label: "Reportes", icon: FileText },
  { id: "settings", label: "Configuración", icon: Settings },
  { id: "users", label: "Usuarios", icon: Users },
];

// Textos que solo se ven con la barra expandida
const REVEAL =
  "whitespace-nowrap opacity-0 transition-[opacity,color,background-color] duration-200 motion-reduce:transition-none group-hover:opacity-100 group-focus-within:opacity-100";

export function Sidebar({ workshop, activeSection, onNavigate }: SidebarProps) {
  return (
    <aside className="relative w-16 shrink-0">
      <div className="group absolute inset-y-0 left-0 z-20 flex w-16 flex-col overflow-hidden border-r border-slate-200 bg-white text-slate-600 shadow-xl transition-[width,background-color,color,border-color] duration-300 motion-reduce:transition-none hover:w-64 focus-within:w-64 dark:border-teal-900 dark:bg-teal-950 dark:text-slate-300">
        {/* Marca del taller */}
        <div className="flex items-center gap-3 p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-sm font-bold text-white transition-colors duration-300 dark:bg-teal-800">
            T
          </div>
          <div className={REVEAL}>
            <p className="text-lg font-bold leading-tight text-slate-900 dark:text-white">
              TALLER WEB
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Panel de administración
            </p>
          </div>
        </div>

        {/* Navegación */}
        <nav className="flex-1 p-3">
          <p
            className={`mb-2 px-2.5 text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400 ${REVEAL}`}
          >
            Espacio de trabajo
          </p>

          <ul className="space-y-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeSection === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-teal-50 text-teal-900 dark:bg-teal-800/60 dark:text-white"
                        : "hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-teal-900/60 dark:hover:text-white"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className={REVEAL}>{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-3 p-3">
          {/* Tarjeta del taller */}
          <div
            className={`w-56 rounded-xl bg-slate-100 p-4 dark:bg-teal-900/60 ${REVEAL}`}
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {workshop.name}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {workshop.address}
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Tarifa estándar
            </p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {workshop.hourlyRate} $ / hora
            </p>
          </div>

          {/* Rol de la sesión */}
          <div className="flex items-center gap-3 px-0.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-teal-600 dark:text-teal-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className={REVEAL}>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Administrador
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sesión autenticada
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
