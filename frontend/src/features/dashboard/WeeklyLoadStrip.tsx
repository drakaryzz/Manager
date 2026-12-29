import type { DayOfWeek } from "@/types/equipment";
import type { DayLoadStats } from "@/lib/statistics";
import { Card } from "@/components/ui/Card";
import { formatNumber } from "./format";

interface WeeklyLoadStripProps {
  dailyLoad: DayLoadStats[];
  highestLoadDays: DayOfWeek[];
  lowestLoadDays: DayOfWeek[];
}

const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: "Lun",
  tuesday: "Mar",
  wednesday: "Mié",
  thursday: "Jue",
  friday: "Vie",
  saturday: "Sáb",
  sunday: "Dom",
};

// Intensidad del color según qué tan cargado está el día respecto al máximo
function getIntensityClass(hours: number, maxHours: number): string {
  const ratio = maxHours > 0 ? hours / maxHours : 0;
  if (ratio < 0.4) {
    return "bg-teal-50 text-teal-900 dark:bg-teal-900/40 dark:text-teal-100";
  }
  if (ratio < 0.75) {
    return "bg-teal-100 text-teal-900 dark:bg-teal-800/70 dark:text-teal-50";
  }
  return "bg-teal-200 text-teal-950 dark:bg-teal-700 dark:text-white";
}

export function WeeklyLoadStrip({
  dailyLoad,
  highestLoadDays,
  lowestLoadDays,
}: WeeklyLoadStripProps) {
  const hours = dailyLoad.map((d) => d.totalHours);
  const maxHours = Math.max(...hours);
  const minHours = Math.min(...hours);
  const hasLoad = maxHours > 0;
  // Si todos los días valen lo mismo no tiene sentido resaltar extremos
  const hasSpread = maxHours !== minHours;

  return (
    <Card className={`p-5`}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Carga de la semana
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Más intenso = más horas
        </p>
      </div>

      <ul className="grid grid-cols-7 gap-2">
        {dailyLoad.map(({ day, totalHours }) => {
          const isHighest = hasSpread && highestLoadDays.includes(day);
          const isLowest = hasSpread && lowestLoadDays.includes(day);

          const colorClass = isHighest
            ? "bg-amber-500 text-slate-950"
            : getIntensityClass(totalHours, maxHours);
          const ringClass = isLowest
            ? "ring-1 ring-inset ring-teal-500 dark:ring-teal-300"
            : "";

          return (
            <li
              key={day}
              className={`rounded-xl px-1 py-2.5 text-center transition-colors duration-200 ${colorClass} ${ringClass}`}
            >
              <span className="block text-xs opacity-80">
                {DAY_LABELS[day]}
              </span>
              <span className="block text-lg font-semibold">
                {formatNumber(totalHours)}
              </span>
              <span className="sr-only">
                horas{isHighest && ", día con más carga"}
                {isLowest && ", día con menos carga"}
              </span>
            </li>
          );
        })}
      </ul>

      {!hasLoad ? (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Todavía no hay horas registradas esta semana.
        </p>
      ) : (
        hasSpread && (
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-sm bg-amber-500"
                aria-hidden="true"
              />
              Día con más carga
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-sm border border-teal-500 dark:border-teal-300"
                aria-hidden="true"
              />
              Día con menos carga
            </span>
          </div>
        )
      )}
    </Card>
  );
}
