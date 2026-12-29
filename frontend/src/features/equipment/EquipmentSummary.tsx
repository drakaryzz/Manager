import { Card } from "@/components/ui/Card";
import type { Equipment } from "@/types/equipment";
import { calculateEquipmentPrice } from "@/lib/pricing";
import { calculateTypeComparison } from "@/lib/statistics";
import { STATUS_CONFIG, STATUS_ORDER } from "./equipmentStatus";
import { TYPE_COLORS } from "@/lib/typeColors";

interface EquipmentSummaryProps {
  equipment: Equipment[];
  hourlyRate: number;
}

const CARD_CLASS = "flex flex-col gap-1.5 p-4";

const FOOTER_CLASS =
  "mt-auto border-t border-slate-100 pt-2.5 dark:border-teal-900/60";

function formatEquipmentCount(count: number): string {
  return `${count} ${count === 1 ? "equipo" : "equipos"}`;
}

export function EquipmentSummary({
  equipment,
  hourlyRate,
}: EquipmentSummaryProps) {
  const totalCount = equipment.length;
  // Precio del backend; el cálculo local queda solo como respaldo
  const getPrice = (item: Equipment) =>
    item.finalPrice ?? calculateEquipmentPrice(item, hourlyRate).finalPrice;
  const sumPrices = (items: Equipment[]) =>
    items.reduce((sum, item) => sum + getPrice(item), 0);

  const totalRevenue = sumPrices(equipment);
  const byType = calculateTypeComparison(equipment, hourlyRate);
  const averagePrice = totalCount > 0 ? totalRevenue / totalCount : 0;

  // Cantidad de equipos por estado
  const statusCounts = STATUS_ORDER.map((status) => ({
    status,
    count: equipment.filter((item) => item.status === status).length,
  }));

  // Equipo con el precio final más alto
  let highest: { id: string; price: number } | null = null;
  for (const item of equipment) {
    const finalPrice = getPrice(item);
    if (
      Number.isFinite(finalPrice) &&
      (!highest || finalPrice > highest.price)
    ) {
      highest = { id: item.id, price: finalPrice };
    }
  }

  const getPercent = (revenue: number) =>
    totalRevenue > 0 ? Math.round((revenue / totalRevenue) * 100) : 0;

  const typeRows = [
    {
      key: "mechanical",
      label: "Mecánicos",
      barClassName: TYPE_COLORS.mechanical.bg,
      stats: byType.mechanical,
      revenue: sumPrices(equipment.filter((e) => e.type === "mechanical")),
    },
    {
      key: "electrical",
      label: "Eléctricos",
      barClassName: TYPE_COLORS.electrical.bg,
      stats: byType.electrical,
      revenue: sumPrices(equipment.filter((e) => e.type === "electrical")),
    },
  ] as const;

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1fr_1.8fr]">
      {/* Tarjeta 1: cantidad de equipos y desglose por estado */}
      <Card className={CARD_CLASS}>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Equipos facturados esta semana
        </p>
        <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
          {totalCount}{" "}
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {totalCount === 1 ? "equipo" : "equipos"}
          </span>
        </p>

        <div className={`${FOOTER_CLASS} space-y-2`}>
          {totalCount === 0 ? (
            <div className="h-2 rounded-full bg-slate-200 dark:bg-teal-900/60" />
          ) : (
            <div className="flex h-2 gap-0.5">
              {statusCounts
                .filter(({ count }) => count > 0)
                .map(({ status, count }) => (
                  <div
                    key={status}
                    style={{ flex: count }}
                    className={`rounded-full ${STATUS_CONFIG[status].barClassName}`}
                  />
                ))}
            </div>
          )}

          <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            {statusCounts.map(({ status, count }) => (
              <li key={status} className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${STATUS_CONFIG[status].barClassName}`}
                />
                <span>
                  {STATUS_CONFIG[status].shortLabel} · {count}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      {/* Tarjeta 2: total facturado */}
      <Card className={CARD_CLASS}>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Total facturado
        </p>
        <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
          ${totalRevenue.toFixed(2)}
        </p>

        <div
          className={`${FOOTER_CLASS} space-y-1 text-xs text-slate-500 dark:text-slate-400`}
        >
          <p>Promedio por equipo: ${averagePrice.toFixed(2)}</p>
          <p>
            Mayor:{" "}
            {highest
              ? `${highest.id} · $${highest.price.toFixed(2)}`
              : "sin equipos"}
          </p>
        </div>
      </Card>

      {/* Tarjeta 3: comparativa de ingresos por tipo */}
      <Card className={`${CARD_CLASS} gap-3`}>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Ingresos por tipo de equipo
        </p>

        {typeRows.map(({ key, label, barClassName, stats, revenue }) => {
          const percent = getPercent(revenue);
          return (
            <div key={key}>
              <div className="mb-1 flex items-center justify-between text-sm text-slate-700 dark:text-slate-200">
                <span>
                  {label} · {formatEquipmentCount(stats.count)} · {percent} %
                </span>
                <span className="font-semibold">${revenue.toFixed(2)}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-teal-900/60">
                <div
                  style={{ width: `${percent}%` }}
                  className={`h-2 rounded-full transition-all duration-300 ${barClassName}`}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Promedio {Number(stats.averageHours.toFixed(1))} h por equipo
              </p>
            </div>
          );
        })}
      </Card>
    </div>
  );
}
