import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Power,
  Trash2,
} from "lucide-react";
import type { Technician } from "@/types/technician.ts";

export type SortState = "none" | "asc" | "desc";

interface TechnicianTableProps {
  technicians: Technician[];
  assignedCounts: Record<string, number>;
  onToggleActive: (id: string) => void;
  onDelete: (id: string) => void;
  hoursSort: SortState;
  statusSort: SortState;
  onHoursSort: () => void;
  onStatusSort: () => void;
}

const COLUMN_COUNT = 7;

function SortIcon({ state }: { state: SortState }) {
  return (
    <span className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
      <ChevronsUpDown
        aria-hidden="true"
        className={`absolute h-3.5 w-3.5 transition-all duration-200 ease-out ${
          state === "none" ? "opacity-40 scale-100" : "opacity-0 scale-50"
        }`}
      />
      <ArrowDown
        aria-hidden="true"
        className={`absolute h-3.5 w-3.5 transition-all duration-200 ease-out ${
          state === "desc" ? "opacity-100 scale-100" : "opacity-0 scale-50"
        }`}
      />
      <ArrowUp
        aria-hidden="true"
        className={`absolute h-3.5 w-3.5 transition-all duration-200 ease-out ${
          state === "asc" ? "opacity-100 scale-100" : "opacity-0 scale-50"
        }`}
      />
    </span>
  );
}

export function TechnicianTable({
  technicians,
  assignedCounts,
  onToggleActive,
  onDelete,
  hoursSort,
  statusSort,
  onHoursSort,
  onStatusSort,
}: TechnicianTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-lg dark:shadow-teal-950/40">
      <table
        aria-label="Técnicos registrados"
        className="w-full border-collapse text-left text-sm"
      >
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 transition-colors duration-300 dark:border-teal-900 dark:bg-teal-900/60 dark:text-slate-400">
            <th scope="col" className="px-4 py-3.5 font-semibold">
              ID
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Nombre completo
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Especialidad
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              <button
                type="button"
                onClick={onHoursSort}
                aria-label={`Ordenar por horas máximas semanales (actualmente ${
                  hoursSort === "desc"
                    ? "más horas primero"
                    : hoursSort === "asc"
                      ? "menos horas primero"
                      : "sin ordenar"
                })`}
                className={[
                  "group inline-flex items-center gap-1.5 rounded-md px-1 -mx-1 whitespace-nowrap",
                  "uppercase tracking-wider",
                  "transition-colors duration-200",
                  "focus:outline-none focus:ring-2 focus:ring-amber-500/40",
                  "cursor-pointer",
                  hoursSort !== "none"
                    ? "text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300"
                    : "hover:text-slate-700 dark:hover:text-white",
                ].join(" ")}
              >
                <span>Horas semanales</span>
                <span className="inline-flex transition-transform duration-150 group-active:scale-90">
                  <SortIcon state={hoursSort} />
                </span>
              </button>
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              <button
                type="button"
                onClick={onStatusSort}
                aria-label={`Ordenar por estado (actualmente ${
                  statusSort === "desc"
                    ? "activos primero"
                    : statusSort === "asc"
                      ? "deshabilitados primero"
                      : "sin ordenar"
                })`}
                className={[
                  "group inline-flex items-center gap-1.5 rounded-md px-1 -mx-1 whitespace-nowrap",
                  "uppercase tracking-wider",
                  "transition-colors duration-200",
                  "focus:outline-none focus:ring-2 focus:ring-amber-500/40",
                  "cursor-pointer",
                  statusSort !== "none"
                    ? "text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300"
                    : "hover:text-slate-700 dark:hover:text-white",
                ].join(" ")}
              >
                <span>Estado</span>
                <span className="inline-flex transition-transform duration-150 group-active:scale-90">
                  <SortIcon state={statusSort} />
                </span>
              </button>
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Equipos asignados
            </th>
            <th scope="col" className="px-4 py-3.5 text-right font-semibold">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 transition-colors duration-300 dark:divide-teal-900/50">
          {technicians.length === 0 ? (
            <tr>
              <td
                colSpan={COLUMN_COUNT}
                className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                No hay técnicos que coincidan con los filtros actuales.
              </td>
            </tr>
          ) : (
            technicians.map((technician) => {
              const assignedCount = assignedCounts[technician.id] ?? 0;
              const isDeleteBlocked = assignedCount > 0;
              const fullName = `${technician.name} ${technician.lastName}`;

              return (
                <tr
                  key={technician.id}
                  className={`transition-colors duration-200 ${
                    technician.active
                      ? "hover:bg-slate-50/70 dark:hover:bg-teal-900/40"
                      : "bg-slate-50/60 text-slate-500 hover:bg-slate-100/70 dark:bg-teal-900/30 dark:text-slate-400 dark:hover:bg-teal-900/50"
                  }`}
                >
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {technician.id}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                    {fullName}
                  </td>
                  <td className="px-4 py-3.5 dark:text-slate-300">
                    {technician.specialty}
                  </td>
                  <td className="px-4 py-3.5 dark:text-slate-300">
                    {technician.maxWeeklyHours}h
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors duration-200 ${
                        technician.active
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
                          : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {technician.active ? "Activo" : "Deshabilitado"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                    {assignedCount === 0 ? "—" : assignedCount}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleActive(technician.id)}
                        aria-label={`${
                          technician.active ? "Deshabilitar" : "Habilitar"
                        } ${fullName}`}
                        className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-200 dark:hover:bg-teal-900 dark:focus:ring-teal-700"
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span>
                          {technician.active ? "Deshabilitar" : "Habilitar"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!isDeleteBlocked) onDelete(technician.id);
                        }}
                        aria-disabled={isDeleteBlocked}
                        title={
                          isDeleteBlocked
                            ? "No se puede eliminar: tiene equipos asignados"
                            : undefined
                        }
                        aria-label={
                          isDeleteBlocked
                            ? `Eliminar ${fullName} (no disponible: tiene equipos asignados)`
                            : `Eliminar ${fullName}`
                        }
                        className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-300 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 dark:focus:ring-red-800 ${
                          isDeleteBlocked
                            ? "cursor-not-allowed opacity-50"
                            : "cursor-pointer hover:bg-red-100 dark:hover:bg-red-950/60"
                        }`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
