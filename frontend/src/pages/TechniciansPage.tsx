import { Pagination } from "@/components/ui/Pagination";
import { usePagination } from "@/lib/usePagination";
import { PageHeader } from "@/components/ui/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";
import { Search, UserPlus, X } from "lucide-react";
import {
  TechnicianTable,
  type TechnicianSortColumn,
} from "@/features/technicians/TechnicianTable";
import { useTechnicians } from "@/features/technicians/useTechnicians";
import { TechnicianForm } from "@/features/technicians/TechnicianForm";
import { SpecialtyFilter } from "@/features/technicians/SpecialtyFilter";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useEquipment } from "@/features/equipment/useEquipment";
import { applySort, useTableSort, type SortState } from "@/lib/tableSort";
import { getSpecialtyLabel } from "@/features/technicians/techniciansService";
import type { Technician } from "@/types/technician.ts";

type PendingAction = { type: "delete"; id: string } | null;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function TechniciansPage() {
  const location = useLocation();
  const initialSort =
    (
      location.state as {
        initialSort?: SortState<TechnicianSortColumn> | null;
      } | null
    )?.initialSort ?? null;

  const {
    technicians,
    loading,
    error,
    refetch,
    createTechnician,
    updateTechnician,
    toggleTechnicianActive,
    deleteTechnician,
  } = useTechnicians();

  const { equipment } = useEquipment();

  const assignedCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of equipment) {
      counts[item.technicianId] = (counts[item.technicianId] ?? 0) + 1;
    }
    return counts;
  }, [equipment]);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const {
    sort,
    cycle,
    reset: resetSort,
  } = useTableSort<TechnicianSortColumn>(initialSort);

  const specialties = useMemo(
    () =>
      Array.from(new Set(technicians.map((t) => t.specialty))).sort((a, b) =>
        getSpecialtyLabel(a).localeCompare(getSpecialtyLabel(b)),
      ),
    [technicians],
  );

  useEffect(() => {
    if (specialtyFilter && !specialties.includes(specialtyFilter)) {
      setSpecialtyFilter("");
    }
  }, [specialties, specialtyFilter]);

  const displayedTechnicians = useMemo(() => {
    const query = normalizeText(searchQuery.trim());

    const filtered = technicians.filter((t) => {
      const matchesSpecialty =
        !specialtyFilter || t.specialty === specialtyFilter;
      const matchesQuery =
        !query ||
        normalizeText(`${t.id} ${t.name} ${t.lastName}`).includes(query);
      return matchesSpecialty && matchesQuery;
    });

    return applySort(filtered, sort, {
      id: (a, b) => a.id.localeCompare(b.id),
      hours: (a, b) => a.maxWeeklyHours - b.maxWeeklyHours,
      status: (a, b) => Number(a.active) - Number(b.active),
    });
  }, [technicians, specialtyFilter, searchQuery, sort]);

  const { page, pageCount, pageItems, setPage } = usePagination(
    displayedTechnicians,
    JSON.stringify([searchQuery, specialtyFilter, sort]),
  );

  const hasActiveFilters =
    searchQuery !== "" || specialtyFilter !== "" || sort.column !== null;

  const clearFilters = () => {
    setSearchQuery("");
    setSpecialtyFilter("");
    resetSort();
  };

  const handleDelete = (id: string) => {
    if ((assignedCounts[id] ?? 0) > 0) return;
    setPendingAction({ type: "delete", id });
  };

  const handleConfirm = async () => {
    const action = pendingAction;
    setPendingAction(null);
    if (action?.type !== "delete") return;

    setActionError(null);
    setActionError(await deleteTechnician(action.id));
  };

  const handleToggleActive = async (technician: Technician) => {
    setActionError(null);
    setActionError(await toggleTechnicianActive(technician));
  };

  const technicianToEdit = technicians.find((t) => t.id === editingId) ?? null;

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

  const technicianToDelete =
    pendingAction?.type === "delete"
      ? technicians.find((t) => t.id === pendingAction.id)
      : undefined;

  return (
    <section className="p-6 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-6xl space-y-4">
        <PageHeader
          title="Técnicos"
          description="Técnicos registrados en el taller"
          action={
            <Button onClick={openCreateForm}>
              <UserPlus className="h-4 w-4" />
              <span>Crear técnico</span>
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

        {actionError && (
          <Alert
            action={
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setActionError(null);
                  refetch();
                }}
              >
                Actualizar lista
              </Button>
            }
          >
            {actionError}
          </Alert>
        )}

        {/* Barra de filtros */}
        <Card className="flex flex-wrap items-end justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, apellido o ID…"
                aria-label="Buscar técnicos"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-800 shadow-sm placeholder:text-slate-400 transition-colors duration-200 focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-500/15 dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-200 dark:placeholder:text-slate-500 sm:w-64"
              />
              {searchQuery && (
                <IconButton
                  onClick={() => setSearchQuery("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2"
                >
                  <X className="h-3.5 w-3.5" />
                </IconButton>
              )}
            </div>

            <SpecialtyFilter
              value={specialtyFilter}
              options={specialties}
              onChange={setSpecialtyFilter}
              getLabel={getSpecialtyLabel}
            />

            {hasActiveFilters && (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                <X className="h-3.5 w-3.5" />
                <span>Limpiar filtros</span>
              </Button>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mostrando{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {displayedTechnicians.length}
            </span>{" "}
            de {technicians.length}
          </p>
        </Card>

        {loading ? (
          <Card className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Cargando técnicos…
          </Card>
        ) : (
          <>
            <TechnicianTable
              technicians={pageItems}
              assignedCounts={assignedCounts}
              onToggleActive={handleToggleActive}
              onEdit={openEditForm}
              onDelete={handleDelete}
              sort={sort}
              onSort={cycle}
            />
            <Pagination page={page} pageCount={pageCount} onChange={setPage} />
          </>
        )}
      </div>

      <TechnicianForm
        isOpen={isFormOpen}
        technicianToEdit={technicianToEdit}
        onClose={closeForm}
        onSubmitTechnician={
          technicianToEdit ? updateTechnician : createTechnician
        }
      />

      <ConfirmDialog
        isOpen={pendingAction !== null}
        variant="danger"
        title="Eliminar técnico"
        message={`¿Eliminar a ${technicianToDelete?.name ?? ""} ${technicianToDelete?.lastName ?? ""}? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        onConfirm={handleConfirm}
        onCancel={() => setPendingAction(null)}
      />
    </section>
  );
}
