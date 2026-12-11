import { CARD_CLASS } from "./cardStyles";
import { formatHours, formatMoney } from "./format";

interface RevenueCardProps {
  totalRevenue: number;
  equipmentCount: number;
  totalHours: number;
  lowestHours: number | null;
  lowestIds: string[];
}

const MAX_VISIBLE_IDS = 3;

interface StatProps {
  label: string;
  value: string;
  detail?: string;
}

function Stat({ label, value, detail }: StatProps) {
  return (
    <div className="text-center">
      <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-lg font-semibold text-slate-900 dark:text-white">
        {value}
      </dd>
      {detail && (
        <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
      )}
    </div>
  );
}

export function RevenueCard({
  totalRevenue,
  equipmentCount,
  totalHours,
  lowestHours,
  lowestIds,
}: RevenueCardProps) {
  const visibleIds = lowestIds.slice(0, MAX_VISIBLE_IDS);
  const hiddenCount = lowestIds.length - visibleIds.length;
  const lowestDetail =
    visibleIds.length > 0
      ? `${visibleIds.join(", ")}${hiddenCount > 0 ? ` +${hiddenCount}` : ""}`
      : undefined;

  return (
    <div className={`${CARD_CLASS} flex flex-col justify-between gap-5 p-5`}>
      {/* Parte superior: Se agregó text-center para centrar el total */}
      <div className="text-center">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Total facturado esta semana
        </p>
        <p className="mt-1 text-4xl font-bold text-slate-900 dark:text-white">
          {formatMoney(totalRevenue)}
        </p>
      </div>

      {/* Parte inferior: Los datos siguen centrados */}
      <dl className="flex flex-wrap justify-center gap-x-12 gap-y-3">
        <Stat label="Equipos" value={String(equipmentCount)} />
        <Stat label="Horas totales" value={formatHours(totalHours)} />
        <Stat
          label="Menos horas"
          value={lowestHours === null ? "—" : formatHours(lowestHours)}
          detail={lowestDetail}
        />
      </dl>
    </div>
  );
}
