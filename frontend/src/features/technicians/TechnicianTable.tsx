import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Pencil, Power, Trash2 } from "lucide-react";
import type { Technician } from "@/types/technician.ts";
import { SortableHeader } from "@/components/ui/SortableHeader";
import type { SortState } from "@/lib/tableSort";
import { getSpecialtyLabel } from "./techniciansService";

export type TechnicianSortColumn = "id" | "hours" | "status";

interface TechnicianTableProps {
  technicians: Technician[];
  assignedCounts: Record<string, number>;
  onToggleActive: (technician: Technician) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  sort: SortState<TechnicianSortColumn>;
  onSort: (column: TechnicianSortColumn) => void;
}

const COLUMN_COUNT = 7;

export function TechnicianTable({
  technicians,
  assignedCounts,
  onToggleActive,
  onEdit,
  onDelete,
  sort,
  onSort,
}: TechnicianTableProps) {
  return (
    <Card className="overflow-x-auto">
      <table
        aria-label="Técnicos registrados"
        className="w-full border-collapse text-left text-sm"
      >
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 transition-colors duration-300 dark:border-teal-900 dark:bg-teal-900/60 dark:text-slate-400">
            <th scope="col" className="px-4 py-3.5 font-semibold">
              <SortableHeader
                label="ID"
                columnName="ID"
                descState="descendente"
                ascState="ascendente"
                direction={sort.column === "id" ? sort.direction : null}
                onClick={() => onSort("id")}
              />
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Nombre completo
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Especialidad
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              <SortableHeader
                label="Horas semanales"
                columnName="horas máximas semanales"
                descState="más horas primero"
                ascState="menos horas primero"
                direction={sort.column === "hours" ? sort.direction : null}
                onClick={() => onSort("hours")}
              />
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              <SortableHeader
                label="Estado"
                columnName="estado"
                descState="activos primero"
                ascState="deshabilitados primero"
                direction={sort.column === "status" ? sort.direction : null}
                onClick={() => onSort("status")}
              />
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
                    {getSpecialtyLabel(technician.specialty)}
                  </td>
                  <td className="px-4 py-3.5 dark:text-slate-300">
                    {technician.maxWeeklyHours}h
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge
                      className={
                        technician.active
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
                          : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }
                    >
                      {technician.active ? "Activo" : "Deshabilitado"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                    {assignedCount === 0 ? "—" : assignedCount}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onEdit(technician.id)}
                        aria-label={`Editar ${fullName}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Editar</span>
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onToggleActive(technician)}
                        aria-label={`${
                          technician.active ? "Deshabilitar" : "Habilitar"
                        } ${fullName}`}
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span>
                          {technician.active ? "Deshabilitar" : "Habilitar"}
                        </span>
                      </Button>

                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => onDelete(technician.id)}
                        aria-disabled={assignedCount > 0}
                        title={
                          assignedCount > 0
                            ? "Tiene equipos asignados"
                            : undefined
                        }
                        aria-label={`Eliminar ${fullName}`}
                        className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Eliminar</span>
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </Card>
  );
}
