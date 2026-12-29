import { Pagination } from "@/components/ui/Pagination";
import { usePagination } from "@/lib/usePagination";
import { PageHeader } from "@/components/ui/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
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

type PendingAction = { type: "delete"; id: string } | null;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function EquipmentPage({ hourlyRate }: EquipmentPageProps) {
  const {
    equipment,
    loading,
    error,
    refetch,
    createEquipment,
    updateEquipment,
    deleteEquipment,
  } = useEquipment();
  const { technicians } = useTechnicians();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { sort, cycle } = useTableSort<EquipmentSortColumn>();

  const technicianNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of technicians) {
      map[t.id] = `${t.name} ${t.lastName}`;
    }
    return map;
  }, [technicians]);

  const priceMap = useMemo(() => {
    const map = new Map<string, { totalHours: number; finalPrice: number }>();
    for (const item of equipment) {
      const { totalHours, finalPrice } = calculateEquipmentPrice(
        item,
        hourlyRate,
      );
      map.set(item.id, {
        totalHours,
        finalPrice: item.finalPrice ?? finalPrice,
      });
    }
    return map;
  }, [equipment, hourlyRate]);

  const displayedEquipment = useMemo(() => {
    const query = normalizeText(searchQuery.trim());

    const filtered = equipment.filter((item) => {
      const matchesType = !typeFilter || item.type === typeFilter;
      const matchesStatus = !statusFilter || item.status === statusFilter;

      const technicianName = technicianNameById[item.technicianId] ?? "";
      const typeLabel = item.type === "mechanical" ? "Mecánico" : "Eléctrico";
      const statusLabel = STATUS_CONFIG[item.status].label;
      const matchesQuery =
        !query ||
        normalizeText(
          `${item.id} ${technicianName} ${typeLabel} ${statusLabel}`,
        ).includes(query);

      return matchesType && matchesStatus && matchesQuery;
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
    searchQuery,
    sort,
    priceMap,
    technicianNameById,
  ]);

  const { page, pageCount, pageItems, setPage } = usePagination(
    displayedEquipment,
    JSON.stringify([searchQuery, typeFilter, statusFilter, sort]),
  );

  const hasActiveFilters =
    searchQuery !== "" || typeFilter !== "" || statusFilter !== "";

  const clearFilters = () => {
    setSearchQuery("");
    setTypeFilter("");
    setStatusFilter("");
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

  const handleSubmitEquipment = async (
    item: Equipment,
  ): Promise<string | null> => {
    if (editingId) {
      return updateEquipment(item);
    }
    return createEquipment(item);
  };

  const handleConfirm = async () => {
    const action = pendingAction;
    setPendingAction(null);
    if (action?.type !== "delete") return;

    setDeleteError(null);
    setDeleteError(await deleteEquipment(action.id));
  };

  return (
    <section className="p-6 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-6xl space-y-4">
        <PageHeader
          title="Equipos"
          description="Equipos recibidos esta semana y su precio estimado"
          action={
            <Button onClick={openCreateForm}>
              <Plus className="h-4 w-4" />
              <span>Nuevo equipo</span>
            </Button>
          }
        />

        {error && (
          <Alert
            action={
              <Button variant="danger" size="sm" onClick={refetch}>
                Reintentar
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {deleteError && (
          <Alert
            action={
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setDeleteError(null);
                  refetch();
                }}
              >
                Actualizar lista
              </Button>
            }
          >
            {deleteError}
          </Alert>
        )}

        <EquipmentSummary equipment={equipment} hourlyRate={hourlyRate} />

        <EquipmentFilters
          typeFilter={typeFilter}
          statusFilter={statusFilter}
          searchQuery={searchQuery}
          shownCount={displayedEquipment.length}
          totalCount={equipment.length}
          onTypeChange={setTypeFilter}
          onStatusChange={setStatusFilter}
          onSearchChange={setSearchQuery}
          onClear={clearFilters}
        />

        {loading ? (
          <Card className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Cargando equipos…
          </Card>
        ) : (
          <>
            <EquipmentTable
              equipment={pageItems}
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
            <Pagination page={page} pageCount={pageCount} onChange={setPage} />
          </>
        )}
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
        title="Eliminar equipo"
        message={`¿Eliminar el equipo ${pendingAction?.type === "delete" ? pendingAction.id : ""}? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        onConfirm={handleConfirm}
        onCancel={() => setPendingAction(null)}
      />
    </section>
  );
}
