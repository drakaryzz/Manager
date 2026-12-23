import { Pencil, Trash2 } from "lucide-react";
import type { Equipment } from "@/types/equipment";
import type { Technician } from "@/types/technician.ts";
import { calculateEquipmentPrice } from "@/lib/pricing";
import { STATUS_CONFIG } from "./equipmentStatus";
import { SortableHeader } from "@/components/ui/SortableHeader";
import type { SortState } from "@/lib/tableSort";

export type EquipmentSortColumn = "id" | "status" | "price" | "hours";

interface EquipmentTableProps {
  equipment: Equipment[];
  technicians: Technician[];
  hourlyRate: number;
  emptyMessage?: string;
  sort: SortState<EquipmentSortColumn>;
  onSort: (column: EquipmentSortColumn) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const COLUMN_COUNT = 7;

// Texto del tipo: "Mecánico · A" o "Eléctrico · 2,5 kW"
function getTypeLabel(item: Equipment): string {
  if (item.type === "mechanical") return `Mecánico · ${item.classification}`;
  const consumption = String(item.hourlyPowerConsumption).replace(".", ",");
  return `Eléctrico · ${consumption} kW`;
}

export function EquipmentTable({
  equipment,
  technicians,
  hourlyRate,
  emptyMessage = "No hay equipos registrados.",
  sort,
  onSort,
  onEdit,
  onDelete,
}: EquipmentTableProps) {
  // Búsqueda rápida del nombre del técnico por su ID
  const technicianNames = new Map(
    technicians.map((t) => [t.id, `${t.name} ${t.lastName}`]),
  );

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-lg dark:shadow-teal-950/40">
      <table
        aria-label="Equipos registrados"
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
              Tipo
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              Técnico
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              <SortableHeader
                label="Horas"
                columnName="horas totales"
                descState="más horas primero"
                ascState="menos horas primero"
                direction={sort.column === "hours" ? sort.direction : null}
                onClick={() => onSort("hours")}
              />
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              <SortableHeader
                label="Precio final"
                columnName="precio final"
                descState="mayor precio primero"
                ascState="menor precio primero"
                direction={sort.column === "price" ? sort.direction : null}
                onClick={() => onSort("price")}
              />
            </th>
            <th scope="col" className="px-4 py-3.5 font-semibold">
              <SortableHeader
                label="Estado"
                columnName="estado"
                descState="primer estado primero"
                ascState="último estado primero"
                direction={sort.column === "status" ? sort.direction : null}
                onClick={() => onSort("status")}
              />
            </th>
            <th scope="col" className="px-4 py-3.5 text-right font-semibold">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 transition-colors duration-300 dark:divide-teal-900/50">
          {equipment.length === 0 ? (
            <tr>
              <td
                colSpan={COLUMN_COUNT}
                className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            equipment.map((item) => {
              const { totalHours, finalPrice } = calculateEquipmentPrice(
                item,
                hourlyRate,
              );
              const status = STATUS_CONFIG[item.status];

              return (
                <tr
                  key={item.id}
                  className="transition-colors duration-200 hover:bg-slate-50/70 dark:hover:bg-teal-900/40"
                >
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {item.id}
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                    {getTypeLabel(item)}
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                    {technicianNames.get(item.technicianId) ??
                      "Técnico no encontrado"}
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                    {totalHours} h
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                    ${finalPrice.toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors duration-200 ${status.className}`}
                    >
                      {status.label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(item.id)}
                        aria-label={`Editar equipo ${item.id}`}
                        className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-200 dark:hover:bg-teal-900 dark:focus:ring-teal-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Eliminar equipo ${item.id}`}
                        className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors duration-200 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-300 cursor-pointer dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/60 dark:focus:ring-red-800"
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
