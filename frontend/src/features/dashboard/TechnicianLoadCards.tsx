import { Gauge } from "lucide-react";
import type { TechnicianLoadStats } from "@/lib/statistics";
import { CARD_CLASS } from "./cardStyles";
import { formatNumber } from "./format";

interface TechnicianLoadCardsProps {
  technicianLoad: TechnicianLoadStats[];
  // Cuántos técnicos mostrar (los que más horas trabajaron)
  limit?: number;
}

const GAUGE_RADIUS = 26;
const GAUGE_CIRCUMFERENCE = 2 * Math.PI * GAUGE_RADIUS;

function getFullName(tech: TechnicianLoadStats): string {
  return `${tech.technicianName} ${tech.technicianLastName}`;
}

export function TechnicianLoadCards({
  technicianLoad,
  limit = 3,
}: TechnicianLoadCardsProps) {
  // Top N por horas trabajadas (desc). Solo técnicos con horas asignadas.
  const topTechnicians = [...technicianLoad]
    .filter((tech) => tech.totalHours > 0)
    .sort(
      (a, b) =>
        b.totalHours - a.totalHours ||
        getFullName(a).localeCompare(getFullName(b)),
    )
    .slice(0, limit);

  // Referencia para el gauge: el que más horas trabajó = 100%
  const maxHours = topTechnicians[0]?.totalHours ?? 0;

  return (
    <section aria-labelledby="technician-load-title" className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Gauge
          className="h-[18px] w-[18px] text-amber-500"
          aria-hidden="true"
        />
        <h2
          id="technician-load-title"
          className="text-base font-semibold text-slate-900 dark:text-white"
        >
          Técnicos que más trabajaron esta semana
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          de mayor a menor
        </span>
      </div>

      {topTechnicians.length === 0 ? (
        <div
          className={`${CARD_CLASS} px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400`}
        >
          No hay técnicos con horas asignadas esta semana.
        </div>
      ) : (
        <div className="grid gap-4 pt-1 sm:grid-cols-2 lg:grid-cols-3">
          {topTechnicians.map((tech, index) => {
            const ratio = maxHours > 0 ? tech.totalHours / maxHours : 0;
            const percent = Math.round(ratio * 100);
            const arcLength = Math.min(ratio, 1) * GAUGE_CIRCUMFERENCE;
            const fullName = getFullName(tech);
            const overloadedHours =
              tech.maxWeeklyHours > 0
                ? tech.totalHours - tech.maxWeeklyHours
                : 0;

            return (
              <div
                key={tech.technicianId}
                className={`${CARD_CLASS} relative flex items-center gap-4 p-4 ${
                  tech.isOverloaded
                    ? "border-red-300 dark:border-red-900/60"
                    : ""
                }`}
              >
                {index === 0 && (
                  <span className="absolute -top-2.5 left-4 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-semibold text-slate-950">
                    Más horas
                  </span>
                )}

                <svg
                  viewBox="0 0 64 64"
                  role="img"
                  aria-label={`${fullName}: ${formatNumber(tech.totalHours)} horas trabajadas`}
                  className="h-16 w-16 shrink-0"
                >
                  <circle
                    cx="32"
                    cy="32"
                    r={GAUGE_RADIUS}
                    fill="none"
                    strokeWidth="7"
                    className="stroke-slate-200 dark:stroke-teal-900"
                  />
                  {arcLength > 0 && (
                    <circle
                      cx="32"
                      cy="32"
                      r={GAUGE_RADIUS}
                      fill="none"
                      strokeWidth="7"
                      strokeLinecap={
                        arcLength >= GAUGE_CIRCUMFERENCE ? "butt" : "round"
                      }
                      strokeDasharray={`${arcLength} ${GAUGE_CIRCUMFERENCE}`}
                      transform="rotate(-90 32 32)"
                      className={
                        tech.isOverloaded ? "stroke-red-500" : "stroke-teal-500"
                      }
                    />
                  )}
                  <text
                    x="32"
                    y="36"
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    className={
                      tech.isOverloaded
                        ? "fill-red-600 dark:fill-red-300"
                        : "fill-slate-900 dark:fill-white"
                    }
                  >
                    {formatNumber(tech.totalHours)}
                  </text>
                </svg>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    {fullName}
                  </p>
                  <p
                    className={`text-xs ${
                      tech.isOverloaded
                        ? "text-red-600 dark:text-red-300"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {formatNumber(tech.totalHours)} h trabajadas
                    {tech.isOverloaded &&
                      overloadedHours > 0 &&
                      ` · +${formatNumber(overloadedHours)} h sobre su máximo`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
