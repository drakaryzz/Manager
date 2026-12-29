import type { EquipmentType, TypeComparisonStats } from "@/lib/statistics";
import { Card } from "@/components/ui/Card";
import { formatHours, formatMoney } from "./format";
import { TYPE_COLORS } from "@/lib/typeColors";

interface TypeRevenueCardProps {
  byType: Record<EquipmentType, TypeComparisonStats>;
}

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const TYPE_ROWS: {
  type: EquipmentType;
  label: string;
  swatchClassName: string;
}[] = [
  {
    type: "mechanical",
    label: "Mecánico",
    swatchClassName: TYPE_COLORS.mechanical.bg,
  },
  {
    type: "electrical",
    label: "Eléctrico",
    swatchClassName: TYPE_COLORS.electrical.bg,
  },
];

export function TypeRevenueCard({ byType }: TypeRevenueCardProps) {
  const totalRevenue =
    byType.mechanical.totalRevenue + byType.electrical.totalRevenue;
  const hasRevenue = totalRevenue > 0;
  const mechanicalShare = hasRevenue
    ? byType.mechanical.totalRevenue / totalRevenue
    : 0;
  const mechanicalPercent = Math.round(mechanicalShare * 100);

  return (
    <Card className={`flex items-center gap-5 p-5`}>
      <svg
        viewBox="0 0 100 100"
        role="img"
        aria-label={
          hasRevenue
            ? `Ingresos: ${mechanicalPercent}% mecánico, ${100 - mechanicalPercent}% eléctrico`
            : "Sin ingresos todavía"
        }
        className="h-28 w-28 shrink-0"
      >
        {/* Anillo base: eléctrico (o gris si todavía no hay ingresos) */}
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="14"
          className={
            hasRevenue
              ? TYPE_COLORS.electrical.stroke
              : "stroke-slate-200 dark:stroke-teal-900"
          }
        />
        {/* Arco mecánico encima del anillo base */}
        {hasRevenue && (
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            strokeWidth="14"
            strokeDasharray={`${mechanicalShare * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            transform="rotate(-90 50 50)"
            className={TYPE_COLORS.mechanical.stroke}
          />
        )}
        <text
          x="50"
          y="48"
          textAnchor="middle"
          fontSize="13"
          fontWeight="600"
          className="fill-slate-900 dark:fill-white"
        >
          {hasRevenue ? `${mechanicalPercent}%` : "—"}
        </text>
        <text
          x="50"
          y="62"
          textAnchor="middle"
          fontSize="9"
          className="fill-slate-500 dark:fill-slate-400"
        >
          mecánico
        </text>
      </svg>

      <div className="flex flex-1 flex-col gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Ingresos por tipo
        </p>

        {TYPE_ROWS.map(({ type, label, swatchClassName }) => {
          const stats = byType[type];
          return (
            <div key={type}>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
                <span
                  className={`h-2 w-2 rounded-sm ${swatchClassName}`}
                  aria-hidden="true"
                />
                {label}
              </div>
              <p className="ml-4 text-xs text-slate-500 dark:text-slate-400">
                {formatMoney(stats.totalRevenue)} · {stats.count}{" "}
                {stats.count === 1 ? "equipo" : "equipos"}
                {stats.count > 0 &&
                  ` · prom. ${formatHours(stats.averageHours)}`}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
