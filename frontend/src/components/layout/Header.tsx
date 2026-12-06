import { Wrench } from "lucide-react";

interface HeaderProps {
  userName: string;
  onLogout: () => void;
}

export function Header({ userName, onLogout }: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
            <Wrench className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold text-slate-900">
            Gestión de Taller
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600">{userName}</span>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  );
}
