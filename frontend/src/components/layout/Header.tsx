import { Moon, Sun, Wrench } from "lucide-react";
import { UserAvatar } from "./UserAvatar";

interface HeaderProps {
  userName: string;
  avatarUrl?: string;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onLogout: () => void;
}

export function Header({
  userName,
  avatarUrl,
  theme,
  onToggleTheme,
  onLogout,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
            <Wrench className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold text-slate-900 dark:text-white transition-colors duration-300">
            Gestión de Taller
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === "dark"
                ? "Cambiar a modo claro"
                : "Cambiar a modo oscuro"
            }
            className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-slate-300 text-slate-600 transition-colors duration-300 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Sun
              aria-hidden="true"
              className={`absolute h-4 w-4 transition-all duration-300 motion-reduce:transition-none ${
                theme === "dark"
                  ? "rotate-0 scale-100 opacity-100"
                  : "-rotate-90 scale-0 opacity-0"
              }`}
            />
            <Moon
              aria-hidden="true"
              className={`absolute h-4 w-4 transition-all duration-300 motion-reduce:transition-none ${
                theme === "dark"
                  ? "rotate-90 scale-0 opacity-0"
                  : "rotate-0 scale-100 opacity-100"
              }`}
            />
          </button>

          <UserAvatar name={userName} imageUrl={avatarUrl} />
          <span className="hidden text-sm text-slate-600 dark:text-slate-300 sm:inline transition-colors duration-300">
            {userName}
          </span>

          <button
            type="button"
            onClick={onLogout}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-900 dark:hover:bg-amber-400 cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  );
}
