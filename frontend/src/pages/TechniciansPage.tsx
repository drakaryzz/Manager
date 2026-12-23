import { useEffect, useMemo, useState } from "react";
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

type PendingAction = { type: "delete"; id: string } | null;

interface TechniciansPageProps {
  initialSort?: SortState<TechnicianSortColumn> | null;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function TechniciansPage({ initialSort }: TechniciansPageProps) {
  const {
    technicians,
    loading,
    error,
    refetch,
    createTechnician,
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

  const handleConfirm = () => {
    if (pendingAction?.type === "delete") deleteTechnician(pendingAction.id);
    setPendingAction(null);
  };

  const technicianToDelete =
    pendingAction?.type === "delete"
      ? technicians.find((t) => t.id === pendingAction.id)
      : undefined;

  return (
    <section className="p-6 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-6xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-lg dark:shadow-teal-950/40">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Técnicos
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Técnicos registrados en el taller
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsFormOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors duration-200 hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50 cursor-pointer dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 dark:focus:ring-amber-400/60"
            >
              <UserPlus className="h-4 w-4" />
              <span>Crear técnico</span>
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 transition-colors duration-200 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={refetch}
              className="rounded-lg border border-red-300 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300 cursor-pointer dark:border-red-800 dark:bg-red-950/60 dark:text-red-200 dark:hover:bg-red-950"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* Barra de filtros */}
        <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:shadow-lg dark:shadow-teal-950/40">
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
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 cursor-pointer dark:hover:bg-teal-900 dark:hover:text-slate-300"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <SpecialtyFilter
              value={specialtyFilter}
              options={specialties}
              onChange={setSpecialtyFilter}
              getLabel={getSpecialtyLabel}
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors duration-200 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer dark:border-teal-800 dark:bg-teal-900/60 dark:text-slate-300 dark:hover:bg-teal-900 dark:focus:ring-teal-700"
              >
                <X className="h-3.5 w-3.5" />
                <span>Limpiar filtros</span>
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mostrando{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {displayedTechnicians.length}
            </span>{" "}
            de {technicians.length}
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500 shadow-sm transition-colors duration-300 dark:border-teal-900 dark:bg-teal-950 dark:text-slate-400">
            Cargando técnicos…
          </div>
        ) : (
          <TechnicianTable
            technicians={displayedTechnicians}
            assignedCounts={assignedCounts}
            onToggleActive={toggleTechnicianActive}
            onDelete={handleDelete}
            sort={sort}
            onSort={cycle}
          />
        )}
      </div>

      <TechnicianForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmitTechnician={createTechnician}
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
