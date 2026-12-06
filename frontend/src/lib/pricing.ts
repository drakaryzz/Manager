import type { DailyHours, Equipment } from "@/types/equipment";

export interface PriceBreakdown {
  totalHours: number;
  surcharge: number;
  finalPrice: number;
}

export function calculateTotalHours(dailyHours: DailyHours): number {
  return (
    dailyHours.monday +
    dailyHours.tuesday +
    dailyHours.wednesday +
    dailyHours.thursday +
    dailyHours.friday +
    dailyHours.saturday +
    dailyHours.sunday
  );
}

export function calculateEquipmentPrice(
  equipment: Equipment,
  workshopHourlyRate: number,
): PriceBreakdown {
  const totalHours = calculateTotalHours(equipment.dailyHours);
  const surcharge =
    equipment.type === "mechanical"
      ? 0.05 * (totalHours * workshopHourlyRate)
      : 0.06 * (totalHours * equipment.hourlyPowerConsumption);
  const finalPrice = equipment.initialCost + surcharge;
  return {
    totalHours,
    surcharge,
    finalPrice,
  };
}
