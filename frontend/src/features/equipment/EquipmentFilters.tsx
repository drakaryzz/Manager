import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Search, X } from "lucide-react";
import { Select, type SelectOption } from "@/components/ui/Select";
import { STATUS_CONFIG, STATUS_ORDER } from "./equipmentStatus";

interface EquipmentFiltersProps {
  typeFilter: string;
  statusFilter: string;
  searchQuery: string;
  shownCount: number;
  totalCount: number;
  onTypeChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSearchChange: (value: string) => void;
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
  searchQuery,
  shownCount,
  totalCount,
  onTypeChange,
  onStatusChange,
  onSearchChange,
  onClear,
}: EquipmentFiltersProps) {
  const hasActiveFilters =
    searchQuery !== "" || typeFilter !== "" || statusFilter !== "";

  return (
    <Card className="flex flex-wrap items-end justify-between gap-3 px-4 py-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-64">
          <Input
            compact
            id="filter-search"
            label="Buscar"
            icon={Search}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ID, técnico, tipo o estado…"
            aria-label="Buscar equipos"
            trailing={
              searchQuery && (
                <IconButton
                  onClick={() => onSearchChange("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2"
                >
                  <X className="h-3.5 w-3.5" />
                </IconButton>
              )
            }
          />
        </div>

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

        {hasActiveFilters && (
          <Button variant="secondary" size="sm" onClick={onClear}>
            <X className="h-3.5 w-3.5" />
            <span>Limpiar filtros</span>
          </Button>
        )}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Mostrando{" "}
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {shownCount}
        </span>{" "}
        de {totalCount}
      </p>
    </Card>
  );
}
