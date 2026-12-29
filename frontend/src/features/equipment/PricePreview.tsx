import { calculateEquipmentPrice } from "@/lib/pricing";
import { toEquipment, type EquipmentFormValues } from "./equipmentFormValues";

interface PricePreviewProps {
  values: EquipmentFormValues;
  hourlyRate: number;
}

export function PricePreview({ values, hourlyRate }: PricePreviewProps) {
  const equipment = toEquipment(values, "");
  const { totalHours, surcharge, finalPrice } = calculateEquipmentPrice(
    equipment,
    hourlyRate,
  );
  const roundedHours = Number(totalHours.toFixed(2));
  const surchargeLabel =
    equipment.type === "mechanical"
      ? `Recargo (5 % × ${roundedHours} h × $${hourlyRate})`
      : `Recargo (6 % × ${roundedHours} h × ${equipment.hourlyPowerConsumption} kW)`;

  return (
    <div className="space-y-1.5 rounded-xl bg-slate-100 px-4 py-3.5 text-sm text-slate-700 transition-colors duration-300 dark:bg-teal-900/60 dark:text-slate-200">
      <div className="flex items-center justify-between">
        <span>Horas totales</span>
        <span>{roundedHours} h</span>
      </div>
      <div className="flex items-center justify-between">
        <span>Costo inicial</span>
        <span>${equipment.initialCost.toFixed(2)}</span>
      </div>
      <div
        key={values.type}
        className="flex items-center justify-between animate-field-in motion-reduce:animate-none"
      >
        <span>{surchargeLabel}</span>
        <span>+ ${surcharge.toFixed(2)}</span>
      </div>
      <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 dark:border-teal-800">
        <span>Precio final</span>
        <span>${finalPrice.toFixed(2)}</span>
      </div>
    </div>
  );
}
