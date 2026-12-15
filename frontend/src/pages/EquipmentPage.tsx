import { useEffect, useMemo, useState } from "react";
import { Plus, RotateCcw } from "lucide-react";
import { EquipmentFilters } from "@/features/equipment/EquipmentFilters";
import { EquipmentForm } from "@/features/equipment/EquipmentForm";
import { EquipmentSummary } from "@/features/equipment/EquipmentSummary";
import {
  EquipmentTable,
  type EquipmentSortColumn,
} from "@/features/equipment/EquipmentTable";
import {
  STATUS_CONFIG,
  STATUS_ORDER,
} from "@/features/equipment/equipmentStatus";
import { getNextEquipmentId } from "@/features/equipment/equipmentUtils";
import { useEquipment } from "@/features/equipment/useEquipment";
import { useTechnicians } from "@/features/technicians/useTechnicians";
import { calculateEquipmentPrice } from "@/lib/pricing";
import { applySort, useTableSort } from "@/lib/tableSort";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { Equipment } from "@/types/equipment";

interface EquipmentPageProps {
  hourlyRate: number;
}

// Acción que está esperando confirmación del usuario
type PendingAction = { type: "delete"; id: string } | { type: "reset" } | null;

// Normaliza texto para búsquedas: minúsculas y sin acentos
function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function EquipmentPage({ hourlyRate }: EquipmentPageProps) {
  const {
    equipment,
    createEquipment,
    updateEquipment,
    deleteEquipment,
    resetEquipment,
  } = useEquipment();
  const { technicians } = useTechnicians();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [technicianFilter, setTechnicianFilter] = useState("");

  const { sort, cycle } = useTableSort<EquipmentSortColumn>();

  // Mapa id → nombre completo del técnico (para búsquedas)
  const technicianNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of technicians) {
      map[t.id] = `${t.name} ${t.lastName}`;
    }
    return map;
  }, [technicians]);

  // Si el técnico filtrado ya no existe, limpia el filtro
  useEffect(() => {
    if (
      technicianFilter &&
      !technicians.some((t) => t.id === technicianFilter)
    ) {
      setTechnicianFilter("");
    }
  }, [technicians, technicianFilter]);

  // Cache de totalHours/finalPrice por equipo para no recalcular en cada comparación
  const priceMap = useMemo(() => {
    const map = new Map<string, { totalHours: number; finalPrice: number }>();
    for (const item of equipment) {
      const { totalHours, finalPrice } = calculateEquipmentPrice(
        item,
        hourlyRate,
      );
      map.set(item.id, { totalHours, finalPrice });
    }
    return map;
  }, [equipment, hourlyRate]);

  const displayedEquipment = useMemo(() => {
    const query = normalizeText(searchQuery.trim());

    const filtered = equipment.filter((item) => {
      const matchesType = !typeFilter || item.type === typeFilter;
      const matchesStatus = !statusFilter || item.status === statusFilter;
      const matchesTechnician =
        !technicianFilter || item.technicianId === technicianFilter;

      const technicianName = technicianNameById[item.technicianId] ?? "";
      const typeLabel = item.type === "mechanical" ? "Mecánico" : "Eléctrico";
      const statusLabel = STATUS_CONFIG[item.status].label;
      const matchesQuery =
        !query ||
        normalizeText(
          `${item.id} ${technicianName} ${typeLabel} ${statusLabel}`,
        ).includes(query);

      return matchesType && matchesStatus && matchesTechnician && matchesQuery;
    });

    return applySort(filtered, sort, {
      id: (a, b) => a.id.localeCompare(b.id),
      status: (a, b) =>
        STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status),
      price: (a, b) =>
        (priceMap.get(a.id)?.finalPrice ?? 0) -
        (priceMap.get(b.id)?.finalPrice ?? 0),
      hours: (a, b) =>
        (priceMap.get(a.id)?.totalHours ?? 0) -
        (priceMap.get(b.id)?.totalHours ?? 0),
    });
  }, [
    equipment,
    typeFilter,
    statusFilter,
    technicianFilter,
    searchQuery,
    sort,
    priceMap,
    technicianNameById,
  ]);

  const hasActiveFilters =
    searchQuery !== "" ||
    typeFilter !== "" ||
    statusFilter !== "" ||
    technicianFilter !== "";

  const clearFilters = () => {
    setSearchQuery("");
    setTypeFilter("");
    setStatusFilter("");
    setTechnicianFilter("");
  };

  const equipmentToEdit = editingId
    ? (equipment.find((item) => item.id === editingId) ?? null)
    : null;

  const openCreateForm = () => {
    setEditingId(null);
    setIsFormOpen(true);
  };

  const openEditForm = (id: string) => {
    setEditingId(id);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
  };

  // Devuelve un mensaje de error, o null si se guardó bien
  const handleSubmitEquipment = (item: Equipment): string | null => {
    if (editingId) {
      updateEquipment(item);
      return null;
    }
    return createEquipment(item);
  };

  const handleConfirm = () => {
    if (pendingAction?.type === "delete") deleteEquipment(pendingAction.id);
    if (pendingAction?.type === "reset") resetEquipment();
    setPendingAction(null);
  };

  return (
    <section className="p-6 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-lg dark:shadow-teal-950/40">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Equipos
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Equipos recibidos esta semana y su precio estimado
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPendingAction({ type: "reset" })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors duration-200 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-200 dark:hover:bg-teal-900 dark:focus:ring-teal-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restablecer</span>
            </button>

            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors duration-200 hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50 cursor-pointer dark:focus:ring-amber-400/60"
            >
              <Plus className="h-4 w-4" />
              <span>Nuevo equipo</span>
            </button>
          </div>
        </header>

        <EquipmentSummary equipment={equipment} hourlyRate={hourlyRate} />

        <EquipmentFilters
          typeFilter={typeFilter}
          statusFilter={statusFilter}
          technicianFilter={technicianFilter}
          searchQuery={searchQuery}
          technicians={technicians}
          shownCount={displayedEquipment.length}
          totalCount={equipment.length}
          onTypeChange={setTypeFilter}
          onStatusChange={setStatusFilter}
          onTechnicianChange={setTechnicianFilter}
          onSearchChange={setSearchQuery}
          onClear={clearFilters}
        />

        <EquipmentTable
          equipment={displayedEquipment}
          technicians={technicians}
          hourlyRate={hourlyRate}
          emptyMessage={
            hasActiveFilters
              ? "No hay equipos que coincidan con la búsqueda o los filtros actuales."
              : "No hay equipos registrados."
          }
          sort={sort}
          onSort={cycle}
          onEdit={openEditForm}
          onDelete={(id) => setPendingAction({ type: "delete", id })}
        />
      </div>

      <EquipmentForm
        isOpen={isFormOpen}
        equipmentToEdit={equipmentToEdit}
        suggestedId={getNextEquipmentId(equipment)}
        technicians={technicians}
        hourlyRate={hourlyRate}
        onClose={closeForm}
        onSubmitEquipment={handleSubmitEquipment}
      />

      <ConfirmDialog
        isOpen={pendingAction !== null}
        variant="danger"
        title={
          pendingAction?.type === "reset"
            ? "Restablecer equipos"
            : "Eliminar equipo"
        }
        message={
          pendingAction?.type === "reset"
            ? "Se restablecerán los equipos iniciales y los cambios actuales se perderán."
            : `¿Eliminar el equipo ${pendingAction?.type === "delete" ? pendingAction.id : ""}? Esta acción no se puede deshacer.`
        }
        confirmLabel={
          pendingAction?.type === "reset" ? "Restablecer" : "Eliminar"
        }
        onConfirm={handleConfirm}
        onCancel={() => setPendingAction(null)}
      />
    </section>
  );
}
