import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { ArrowRight, Users } from "lucide-react";
import { RevenueCard } from "@/features/dashboard/RevenueCard";
import { TypeRevenueCard } from "@/features/dashboard/TypeRevenueCard";
import { WeeklyLoadStrip } from "@/features/dashboard/WeeklyLoadStrip";
import { TechnicianLoadCards } from "@/features/dashboard/TechnicianLoadCards";
import { useEquipment } from "@/features/equipment/useEquipment";
import { useTechnicians } from "@/features/technicians/useTechnicians";
import {
  calculateDailyLoadSummary,
  calculateTechnicianLoad,
  calculateTotalRevenue,
  calculateTypeComparison,
  getLowestHoursEquipment,
} from "@/lib/statistics";

interface DashboardPageProps {
  hourlyRate: number;
}

export function DashboardPage({ hourlyRate }: DashboardPageProps) {
  const navigate = useNavigate();

  const equipmentData = useEquipment();
  const techniciansData = useTechnicians();
  const { equipment } = equipmentData;
  const { technicians } = techniciansData;

  const loading = equipmentData.loading || techniciansData.loading;
  const error = equipmentData.error ?? techniciansData.error;

  const retry = () => {
    equipmentData.refetch();
    techniciansData.refetch();
  };

  // Botón del dashboard: abre Técnicos ordenados por más horas primero
  const handleViewTechnicians = () => {
    navigate("/technicians", {
      state: { initialSort: { column: "hours", direction: "desc" } },
    });
  };

  // Todas las estadísticas salen de las funciones de statistics.ts
  const stats = useMemo(() => {
    const dailySummary = calculateDailyLoadSummary(equipment);

    return {
      totalRevenue: calculateTotalRevenue(equipment, hourlyRate),
      lowestHours: getLowestHoursEquipment(equipment),
      byType: calculateTypeComparison(equipment, hourlyRate),
      dailyLoad: dailySummary.dailyLoad,
      highestLoadDays: dailySummary.highestLoadDays,
      lowestLoadDays: dailySummary.lowestLoadDays,
      totalHours: dailySummary.dailyLoad.reduce(
        (acc, day) => acc + day.totalHours,
        0,
      ),
      technicianLoad: calculateTechnicianLoad(equipment, technicians),
    };
  }, [equipment, technicians, hourlyRate]);

  return (
    <section className="p-6 text-slate-900 dark:text-slate-100">
      <h1 className="sr-only">Resumen</h1>

      <div className="mx-auto max-w-6xl space-y-4 pb-20">
        {loading ? (
          <Card
            role="status"
            className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
          >
            Cargando resumen…
          </Card>
        ) : error ? (
          <Alert
            action={
              <Button variant="danger" size="sm" onClick={retry}>
                Reintentar
              </Button>
            }
          >
            {error}
          </Alert>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              <RevenueCard
                totalRevenue={stats.totalRevenue}
                equipmentCount={equipment.length}
                totalHours={stats.totalHours}
                lowestHours={stats.lowestHours.hours}
                lowestIds={stats.lowestHours.ids}
              />
              <TypeRevenueCard byType={stats.byType} />
            </div>

            <WeeklyLoadStrip
              dailyLoad={stats.dailyLoad}
              highestLoadDays={stats.highestLoadDays}
              lowestLoadDays={stats.lowestLoadDays}
            />

            <TechnicianLoadCards technicianLoad={stats.technicianLoad} />
          </>
        )}
      </div>

      {createPortal(
        <button
          type="button"
          onClick={handleViewTechnicians}
          className="fixed bottom-6 right-6 inline-flex items-center gap-2 rounded-full bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg transition-colors duration-200 hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50 cursor-pointer dark:focus:ring-amber-400/60"
        >
          <Users className="h-4 w-4" />
          <span>Ver lista de técnicos</span>
          <ArrowRight className="h-4 w-4" />
        </button>,
        document.body,
      )}
    </section>
  );
}
