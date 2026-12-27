import type { DayOfWeek, Equipment } from "@/types/equipment";
import { calculateEquipmentPrice, calculateTotalHours } from "./pricing";
import type { Technician } from "@/types/technician";
import type { Week } from "@/types/week";

export type EquipmentType = Equipment["type"];

export interface TypeComparisonStats {
  count: number;
  totalRevenue: number;
  averageHours: number;
}

export interface DayLoadStats {
  day: DayOfWeek;
  totalHours: number;
}

export interface TechnicianLoadStats {
  technicianId: string;
  technicianName: string;
  technicianLastName: string;
  totalHours: number;
  maxWeeklyHours: number;
  isOverloaded: boolean;
}

export interface WeeklyStatistics {
  totalRevenue: number;
  lowestHoursEquipmentIds: string[];
  lowestHoursValue: number | null;
  byType: Record<EquipmentType, TypeComparisonStats>;
  dailyLoad: DayLoadStats[];
  highestLoadDays: DayOfWeek[];
  lowestLoadDays: DayOfWeek[];
  technicianLoad: TechnicianLoadStats[];
}

const ORDERED_DAYS: readonly DayOfWeek[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

function createEmptyDayTotals(): Record<DayOfWeek, number> {
  return {
    monday: 0,
    tuesday: 0,
    wednesday: 0,
    thursday: 0,
    friday: 0,
    saturday: 0,
    sunday: 0,
  };
}

export function getLowestHoursEquipment(equipmentList: readonly Equipment[]): {
  ids: string[];
  hours: number | null;
} {
  if (equipmentList.length === 0) {
    return { ids: [], hours: null };
  }

  let minHours = Infinity;
  let ids: string[] = [];

  for (const item of equipmentList) {
    const hours = calculateTotalHours(item.dailyHours);
    if (!Number.isFinite(hours)) continue;

    if (hours < minHours) {
      minHours = hours;
      ids = [item.id];
    } else if (hours === minHours) {
      ids.push(item.id);
    }
  }

  if (ids.length === 0) {
    return { ids: [], hours: null };
  }

  return { ids, hours: minHours };
}

export function calculateTotalRevenue(
  equipmentList: readonly Equipment[],
  workshopHourlyRate: number,
): number {
  return equipmentList.reduce((acc, item) => {
    const { finalPrice } = calculateEquipmentPrice(item, workshopHourlyRate);
    if (!Number.isFinite(finalPrice)) return acc;
    return acc + finalPrice;
  }, 0);
}

export function calculateTypeComparison(
  equipmentList: readonly Equipment[],
  workshopHourlyRate: number,
): Record<EquipmentType, TypeComparisonStats> {
  let mechanicalCount = 0;
  let mechanicalRevenue = 0;
  let mechanicalHoursSum = 0;

  let electricalCount = 0;
  let electricalRevenue = 0;
  let electricalHoursSum = 0;

  for (const item of equipmentList) {
    const { totalHours, finalPrice } = calculateEquipmentPrice(
      item,
      workshopHourlyRate,
    );

    if (!Number.isFinite(totalHours) || !Number.isFinite(finalPrice)) {
      continue;
    }

    switch (item.type) {
      case "mechanical":
        mechanicalCount += 1;
        mechanicalRevenue += finalPrice;
        mechanicalHoursSum += totalHours;
        break;
      case "electrical":
        electricalCount += 1;
        electricalRevenue += finalPrice;
        electricalHoursSum += totalHours;
        break;
      default: {
        throw new Error("Tipo de equipo no soportado");
      }
    }
  }

  return {
    mechanical: {
      count: mechanicalCount,
      totalRevenue: mechanicalRevenue,
      averageHours:
        mechanicalCount > 0 ? mechanicalHoursSum / mechanicalCount : 0,
    },
    electrical: {
      count: electricalCount,
      totalRevenue: electricalRevenue,
      averageHours:
        electricalCount > 0 ? electricalHoursSum / electricalCount : 0,
    },
  };
}

export function calculateDailyLoadSummary(
  equipmentList: readonly Equipment[],
): {
  dailyLoad: DayLoadStats[];
  highestLoadDays: DayOfWeek[];
  lowestLoadDays: DayOfWeek[];
} {
  const dayTotals = createEmptyDayTotals();

  for (const item of equipmentList) {
    for (const day of ORDERED_DAYS) {
      const hours = item.dailyHours[day];
      if (Number.isFinite(hours)) {
        dayTotals[day] += hours;
      }
    }
  }

  const dailyLoad: DayLoadStats[] = ORDERED_DAYS.map((day) => ({
    day,
    totalHours: dayTotals[day],
  }));

  const maxHours = Math.max(...dailyLoad.map((d) => d.totalHours));
  const minHours = Math.min(...dailyLoad.map((d) => d.totalHours));

  return {
    dailyLoad,
    highestLoadDays: dailyLoad
      .filter((d) => d.totalHours === maxHours)
      .map((d) => d.day),
    lowestLoadDays: dailyLoad
      .filter((d) => d.totalHours === minHours)
      .map((d) => d.day),
  };
}

export function calculateTechnicianLoad(
  equipmentList: readonly Equipment[],
  technicians: readonly Technician[],
): TechnicianLoadStats[] {
  const hoursByTechnician: Record<string, number> = {};

  for (const item of equipmentList) {
    const technicianId = item.technicianId;
    if (!technicianId) continue;

    const totalHours = calculateTotalHours(item.dailyHours);
    if (!Number.isFinite(totalHours)) continue;

    hoursByTechnician[technicianId] =
      (hoursByTechnician[technicianId] ?? 0) + totalHours;
  }

  return technicians.map((tech) => {
    const totalHours = hoursByTechnician[tech.id] ?? 0;
    return {
      technicianId: tech.id,
      technicianName: tech.name,
      technicianLastName: tech.lastName,
      totalHours,
      maxWeeklyHours: tech.maxWeeklyHours,
      isOverloaded: totalHours > tech.maxWeeklyHours,
    };
  });
}

export function calculateWeeklyStatistics(
  week: Week,
  workshopHourlyRate: number,
  technicians: readonly Technician[],
): WeeklyStatistics {
  const { equipmentList } = week;
  const lowestHours = getLowestHoursEquipment(equipmentList);
  const dailySummary = calculateDailyLoadSummary(equipmentList);

  return {
    totalRevenue: calculateTotalRevenue(equipmentList, workshopHourlyRate),
    lowestHoursEquipmentIds: lowestHours.ids,
    lowestHoursValue: lowestHours.hours,
    byType: calculateTypeComparison(equipmentList, workshopHourlyRate),
    dailyLoad: dailySummary.dailyLoad,
    highestLoadDays: dailySummary.highestLoadDays,
    lowestLoadDays: dailySummary.lowestLoadDays,
    technicianLoad: calculateTechnicianLoad(equipmentList, technicians),
  };
}
