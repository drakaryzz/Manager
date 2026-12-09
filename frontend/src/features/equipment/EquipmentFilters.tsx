import { X } from "lucide-react";
import { Select, type SelectOption } from "@/components/ui/Select";
import type { Technician } from "@/types/technician.ts";
import { STATUS_CONFIG, STATUS_ORDER } from "./equipmentStatus";

interface EquipmentFiltersProps {
  typeFilter: string;
  statusFilter: string;
  technicianFilter: string;
  technicians: Technician[];
  shownCount: number;
  totalCount: number;
  onTypeChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onTechnicianChange: (value: string) => void;
  onClear: () => void;
}

const TYPE_OPTIONS: SelectOption[] = [
  { value: "", label: "Todos" },
  { value: "mechanical", label: "Mecánico" },
  { value: "electrical", label: "Eléctrico" },
];

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Todos" },
  ...STATUS_ORDER.map((status) => ({
    value: status,
    label: STATUS_CONFIG[status].label,
  })),
];

export function EquipmentFilters({
  typeFilter,
  statusFilter,
  technicianFilter,
  technicians,
  shownCount,
  totalCount,
  onTypeChange,
  onStatusChange,
  onTechnicianChange,
  onClear,
}: EquipmentFiltersProps) {
  const technicianOptions: SelectOption[] = [
    { value: "", label: "Todos" },
    ...technicians.map((t) => ({
      value: t.id,
      label: `${t.name} ${t.lastName}`,
    })),
  ];

  const hasActiveFilters =
    typeFilter !== "" || statusFilter !== "" || technicianFilter !== "";

  return (
    <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-lg dark:shadow-teal-950/40">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-44">
          <Select
            id="filter-type"
            label="Tipo"
            value={typeFilter}
            options={TYPE_OPTIONS}
            onChange={onTypeChange}
          />
        </div>
        <div className="w-52">
          <Select
            id="filter-status"
            label="Estado"
            value={statusFilter}
            options={STATUS_OPTIONS}
            onChange={onStatusChange}
          />
        </div>
        <div className="w-56">
          <Select
            id="filter-technician"
            label="Técnicos"
            value={technicianFilter}
            options={technicianOptions}
            onChange={onTechnicianChange}
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors duration-200 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-300 dark:hover:bg-teal-900 dark:focus:ring-teal-700"
          >
            <X className="h-3.5 w-3.5" />
            <span>Limpiar filtros</span>
          </button>
        )}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Mostrando{" "}
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {shownCount}
        </span>{" "}
        de {totalCount}
      </p>
    </div>
  );
}
